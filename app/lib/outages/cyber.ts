import 'server-only';

import { fetchRaw, isoOrNull, truncate } from './fetch';
import type { InternetOutage, KevEntry, KevSummary } from './types';

/* ---------- CISA Known Exploited Vulnerabilities ---------- */

// Official CISA mirror on GitHub (same file as cisa.gov, more reliable to fetch).
const KEV_URL = 'https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json';

interface KevRaw {
  catalogVersion?: string;
  count?: number;
  vulnerabilities?: {
    cveID: string;
    vendorProject?: string;
    product?: string;
    vulnerabilityName?: string;
    shortDescription?: string;
    dateAdded?: string;
    dueDate?: string;
    knownRansomwareCampaignUse?: string;
  }[];
}

export function parseKev(raw: KevRaw, now = Date.now(), limit = 8): KevSummary {
  const vulns = raw.vulnerabilities ?? [];
  const cutoff = new Date(now - 30 * 86_400_000).toISOString().slice(0, 10);
  const sorted = [...vulns].sort((a, b) => (b.dateAdded ?? '').localeCompare(a.dateAdded ?? ''));
  const latest: KevEntry[] = sorted.slice(0, limit).map((v) => ({
    cveId: v.cveID,
    vendor: v.vendorProject ?? '',
    product: v.product ?? '',
    name: v.vulnerabilityName ?? v.cveID,
    description: truncate(v.shortDescription ?? '', 180),
    dateAdded: v.dateAdded ?? '',
    dueDate: v.dueDate ?? '',
    ransomware: v.knownRansomwareCampaignUse === 'Known',
  }));
  return {
    catalogVersion: raw.catalogVersion ?? '',
    total: raw.count ?? vulns.length,
    addedLast30Days: vulns.filter((v) => (v.dateAdded ?? '') >= cutoff).length,
    latest,
  };
}

/** Every entry of the catalog, untruncated, for the database (cron only). */
export function parseKevCatalog(raw: KevRaw): KevEntry[] {
  return (raw.vulnerabilities ?? [])
    .filter((v) => /^CVE-\d{4}-\d+$/.test(v.cveID ?? ''))
    .map((v) => ({
      cveId: v.cveID,
      vendor: v.vendorProject ?? '',
      product: v.product ?? '',
      name: v.vulnerabilityName ?? v.cveID,
      description: v.shortDescription ?? '',
      dateAdded: v.dateAdded ?? '',
      dueDate: v.dueDate ?? '',
      ransomware: v.knownRansomwareCampaignUse === 'Known',
    }));
}

/** Full catalog, not kept in the data cache (over its 2 MB limit). */
export async function getKevCatalog(): Promise<KevEntry[]> {
  const res = await fetchRaw(KEV_URL, { revalidate: 0, timeoutMs: 20_000 });
  return parseKevCatalog((await res.json()) as KevRaw);
}

// The catalog is ~2.5 MB, over the 2 MB Next data-cache limit, so the small
// parsed summary is kept in memory per serverless instance instead.
const KEV_TTL_MS = 60 * 60 * 1000;
let kevCache: { at: number; value: KevSummary } | null = null;

export async function getKev(): Promise<KevSummary> {
  if (kevCache && Date.now() - kevCache.at < KEV_TTL_MS) return kevCache.value;
  try {
    const res = await fetchRaw(KEV_URL, { revalidate: 3600, timeoutMs: 12_000 });
    const value = parseKev((await res.json()) as KevRaw);
    kevCache = { at: Date.now(), value };
    return value;
  } catch (error) {
    if (kevCache) return kevCache.value; // stale beats nothing
    throw error;
  }
}

/* ---------- IODA internet outages (Georgia Tech) ---------- */

interface IodaEvent {
  location?: string;
  location_name?: string;
  entity?: { code?: string; name?: string; type?: string };
  score?: number;
  start?: number;
  duration?: number;
  datasource?: string;
}

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

function countryName(code: string, fallback?: string): string {
  try {
    return regionNames.of(code) ?? fallback ?? code;
  } catch {
    return fallback ?? code;
  }
}

/** One raw IODA event per country and signal, for the database (not merged per country). */
export interface IodaEventRow {
  countryCode: string;
  countryName: string;
  datasource: string;
  score: number;
  startedAt: string;
  durationMinutes: number | null;
}

export function parseIodaEvents(raw: unknown): IodaEventRow[] {
  const events: IodaEvent[] = Array.isArray((raw as { data?: unknown })?.data) ? (raw as { data: IodaEvent[] }).data : [];
  const out = new Map<string, IodaEventRow>();
  for (const e of events) {
    const code = (e.entity?.code ?? e.location?.split('/')[1] ?? '').toUpperCase();
    const startedAt = isoOrNull(e.start);
    if (!/^[A-Z]{2}$/.test(code) || !startedAt) continue;
    const datasource = e.datasource ?? 'unknown';
    const row: IodaEventRow = {
      countryCode: code,
      countryName: countryName(code, e.entity?.name ?? e.location_name),
      datasource,
      score: typeof e.score === 'number' && Number.isFinite(e.score) ? e.score : 0,
      startedAt,
      durationMinutes: typeof e.duration === 'number' ? Math.round(e.duration / 60) : null,
    };
    const key = `${code}|${datasource}|${startedAt}`;
    const prev = out.get(key);
    if (!prev || row.score > prev.score) out.set(key, row);
  }
  return [...out.values()];
}

/** Last `hours` of IODA events, raw (cron: 48 h so consecutive runs overlap). */
export async function getInternetOutageEvents(hours = 48): Promise<IodaEventRow[]> {
  const until = Math.floor(Date.now() / 1000 / 600) * 600;
  const from = until - hours * 3600;
  const url = `https://api.ioda.inetintel.cc.gatech.edu/v2/outages/events?entityType=country&from=${from}&until=${until}&limit=2000`;
  const res = await fetchRaw(url, { revalidate: 600, timeoutMs: 15_000 });
  return parseIodaEvents(await res.json());
}

export function parseIoda(raw: unknown, limit = 12): InternetOutage[] {
  const events: IodaEvent[] = Array.isArray((raw as { data?: unknown })?.data)
    ? ((raw as { data: IodaEvent[] }).data)
    : [];
  const byCountry = new Map<string, InternetOutage>();
  for (const e of events) {
    const code = (e.entity?.code ?? e.location?.split('/')[1] ?? '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) continue;
    const score = typeof e.score === 'number' && Number.isFinite(e.score) ? e.score : 0;
    const prev = byCountry.get(code);
    const source = e.datasource?.replace(/[-_]/g, ' ');
    if (!prev) {
      byCountry.set(code, {
        countryCode: code,
        countryName: countryName(code, e.entity?.name ?? e.location_name),
        score,
        startedAt: isoOrNull(e.start),
        durationMinutes: typeof e.duration === 'number' ? Math.round(e.duration / 60) : null,
        sources: source ? [source] : [],
      });
    } else {
      prev.score = Math.max(prev.score, score);
      if (source && !prev.sources.includes(source)) prev.sources.push(source);
      const start = isoOrNull(e.start);
      if (start && (!prev.startedAt || start < prev.startedAt)) prev.startedAt = start;
    }
  }
  return [...byCountry.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

export async function getInternetOutages(): Promise<InternetOutage[]> {
  const until = Math.floor(Date.now() / 1000 / 600) * 600; // 10-min buckets keep the URL cacheable
  const from = until - 86_400;
  const url = `https://api.ioda.inetintel.cc.gatech.edu/v2/outages/events?entityType=country&from=${from}&until=${until}&limit=500`;
  const res = await fetchRaw(url, { revalidate: 600, timeoutMs: 12_000 });
  return parseIoda(await res.json());
}
