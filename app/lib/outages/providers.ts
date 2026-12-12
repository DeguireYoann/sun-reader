import 'server-only';

import { safeUrl } from '../safe-url';
import { fetchRaw, htmlToText, isoOrNull, truncate } from './fetch';
import { worst, type Incident, type Level, type ProviderCategory, type ProviderStatus } from './types';

/** Status pages refresh every minute or so; 3 minutes keeps us polite. */
const REVALIDATE = 180;

interface ProviderDef {
  id: string;
  name: string;
  category: ProviderCategory;
  pageUrl: string;
  load: () => Promise<Pick<ProviderStatus, 'level' | 'description' | 'incidents'>>;
  /** Recent incidents, resolved ones included (for the database). Defaults to the open ones from load. */
  history?: () => Promise<Incident[]>;
}

/* ---------- Atlassian Statuspage (and incident.io pages that mirror its API) ---------- */

interface SpSummary {
  status?: { indicator?: string; description?: string };
  incidents?: SpIncident[];
  scheduled_maintenances?: SpIncident[];
}
interface SpIncident {
  id: string;
  name: string;
  status?: string;
  impact?: string;
  created_at?: string;
  started_at?: string;
  updated_at?: string;
  shortlink?: string;
  incident_updates?: { body?: string }[];
}

function spLevel(indicator: string | undefined): Level {
  switch (indicator) {
    case 'none':
      return 'operational';
    case 'minor':
    case 'major':
    case 'critical':
    case 'maintenance':
      return indicator;
    default:
      return 'unknown';
  }
}

function spIncident(i: SpIncident, level: Level): Incident {
  const body = i.incident_updates?.[0]?.body;
  return {
    id: i.id,
    title: i.name,
    level,
    status: i.status ? i.status.replace(/_/g, ' ') : '',
    startedAt: isoOrNull(i.started_at ?? i.created_at),
    updatedAt: isoOrNull(i.updated_at),
    url: safeUrl(i.shortlink),
    detail: body ? truncate(htmlToText(body)) : undefined,
  };
}

function statuspage(base: string) {
  return async () => {
    const res = await fetchRaw(`${base}/api/v2/summary.json`, { revalidate: REVALIDATE });
    const s = (await res.json()) as SpSummary;
    const incidents = (s.incidents ?? []).map((i) => spIncident(i, spLevel(i.impact === 'none' ? 'minor' : i.impact)));
    const maintenance = (s.scheduled_maintenances ?? [])
      .filter((m) => m.status === 'in_progress')
      .map((m) => spIncident(m, 'maintenance'));
    return {
      level: spLevel(s.status?.indicator),
      description: s.status?.description ?? 'Unknown',
      incidents: [...incidents, ...maintenance],
    };
  };
}

/** incidents.json lists the 50 latest incidents, resolved ones included. */
function statuspageHistory(base: string) {
  return async () => {
    const res = await fetchRaw(`${base}/api/v2/incidents.json`, { revalidate: REVALIDATE, timeoutMs: 10_000 });
    const s = (await res.json()) as { incidents?: SpIncident[] };
    return (s.incidents ?? []).map((i) => spIncident(i, spLevel(i.impact === 'none' ? 'minor' : i.impact)));
  };
}

/* ---------- AWS Health Dashboard ---------- */

interface AwsEvent {
  date?: string;
  arn?: string;
  region_name?: string;
  status?: string | number;
  service?: string;
  service_name?: string;
  summary?: string;
  event_log?: { summary?: string; message?: string; status?: string | number; timestamp?: number }[];
}

/** currentevents is served as UTF-16 JSON; the BOM tells the byte order. */
export function decodeAwsJson(bytes: Uint8Array): unknown {
  let text: string;
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    const swapped = new Uint8Array(bytes.length - 2);
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      swapped[i - 2] = bytes[i + 1];
      swapped[i - 1] = bytes[i];
    }
    text = new TextDecoder('utf-16le').decode(swapped);
  } else if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    text = new TextDecoder('utf-16le').decode(bytes.subarray(2));
  } else {
    text = new TextDecoder('utf-8').decode(bytes);
  }
  const trimmed = text.replace(/^﻿/, '').trim();
  return trimmed ? JSON.parse(trimmed) : [];
}

function awsLevel(status: string): Level {
  switch (status) {
    case '0':
      return 'operational';
    case '1':
      return 'minor';
    case '2':
      return 'major';
    case '3':
      return 'critical';
    default:
      return 'minor';
  }
}

export function parseAws(raw: unknown): Pick<ProviderStatus, 'level' | 'description' | 'incidents'> {
  const events = Array.isArray(raw) ? (raw as AwsEvent[]) : [];
  const incidents: Incident[] = [];
  for (const e of events) {
    const last = e.event_log?.at(-1);
    const status = String(last?.status ?? e.status ?? '1');
    if (status === '0') continue;
    const scope = [e.service_name, e.region_name].filter(Boolean).join(' · ');
    incidents.push({
      id: e.arn ?? `${e.service}-${e.date}`,
      title: scope ? `${scope}: ${e.summary ?? 'Service event'}` : e.summary ?? 'Service event',
      level: awsLevel(status),
      status: status === '3' ? 'Disrupted' : status === '2' ? 'Degraded' : 'Informational',
      startedAt: isoOrNull(e.date),
      updatedAt: isoOrNull(last?.timestamp ?? e.date),
      url: 'https://health.aws.amazon.com/health/status',
      detail: last?.message ? truncate(htmlToText(last.message)) : undefined,
    });
  }
  return {
    level: worst(incidents.map((i) => i.level)),
    description: incidents.length ? `${incidents.length} open event${incidents.length > 1 ? 's' : ''}` : 'All services operating normally',
    incidents,
  };
}

async function aws() {
  const res = await fetchRaw('https://health.aws.amazon.com/public/currentevents', { revalidate: REVALIDATE });
  return parseAws(decodeAwsJson(new Uint8Array(await res.arrayBuffer())));
}

/* ---------- Azure (RSS of active incidents) ---------- */

function tag(xml: string, name: string): string | undefined {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? htmlToText(m[1]) : undefined;
}

export function parseAzure(xml: string): Pick<ProviderStatus, 'level' | 'description' | 'incidents'> {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  const incidents: Incident[] = items.map((item, i) => {
    const title = tag(item, 'title') ?? 'Azure incident';
    return {
      id: tag(item, 'guid') ?? `azure-${i}`,
      title,
      level: 'major',
      status: 'Active',
      startedAt: isoOrNull(tag(item, 'pubDate')),
      updatedAt: isoOrNull(tag(item, 'pubDate')),
      url: safeUrl(tag(item, 'link')) ?? 'https://azure.status.microsoft/en-us/status',
      detail: (() => {
        const d = tag(item, 'description');
        return d ? truncate(d) : undefined;
      })(),
    };
  });
  return {
    level: incidents.length ? 'major' : 'operational',
    description: incidents.length ? `${incidents.length} active incident${incidents.length > 1 ? 's' : ''}` : 'No active incidents',
    incidents,
  };
}

async function azure() {
  const res = await fetchRaw('https://azure.status.microsoft/en-us/status/feed/', {
    revalidate: REVALIDATE,
    accept: 'application/rss+xml, application/xml, text/xml',
  });
  return parseAzure(await res.text());
}

/* ---------- Google Cloud ---------- */

interface GcpIncident {
  id: string;
  begin?: string;
  end?: string;
  modified?: string;
  external_desc?: string;
  severity?: string;
  status_impact?: string;
  uri?: string;
  most_recent_update?: { text?: string; status?: string };
  affected_products?: { title?: string }[];
}

function gcpIncidents(raw: unknown, keep: (i: GcpIncident) => boolean): Incident[] {
  const list = Array.isArray(raw) ? (raw as GcpIncident[]) : [];
  return list
    .filter(keep)
    .map((i) => {
      const products = (i.affected_products ?? []).map((p) => p.title).filter(Boolean).slice(0, 3).join(', ');
      const level: Level =
        i.severity === 'high' ? 'major' : i.status_impact === 'SERVICE_OUTAGE' ? 'critical' : 'minor';
      return {
        id: i.id,
        title: products ? `${products}: ${i.external_desc ?? 'Incident'}` : i.external_desc ?? 'Incident',
        level,
        status: (i.status_impact ?? i.most_recent_update?.status ?? '').replace(/_/g, ' ').toLowerCase(),
        startedAt: isoOrNull(i.begin),
        updatedAt: isoOrNull(i.modified),
        url: safeUrl(i.uri, 'https://status.cloud.google.com/') ?? 'https://status.cloud.google.com/',
        detail: i.most_recent_update?.text
          ? truncate(htmlToText(i.most_recent_update.text).replace(/\*\*|__|^#+\s*/gm, ''))
          : undefined,
      };
    });
}

export function parseGcp(raw: unknown): Pick<ProviderStatus, 'level' | 'description' | 'incidents'> {
  const incidents = gcpIncidents(raw, (i) => !i.end);
  return {
    level: worst(incidents.map((i) => i.level)),
    description: incidents.length ? `${incidents.length} ongoing incident${incidents.length > 1 ? 's' : ''}` : 'No ongoing incidents',
    incidents,
  };
}

const GCP_INCIDENTS = 'https://status.cloud.google.com/incidents.json';

async function gcp() {
  // incidents.json lists the full history (~1 MB); only unresolved ones are kept.
  const res = await fetchRaw(GCP_INCIDENTS, { revalidate: REVALIDATE, timeoutMs: 10_000 });
  return parseGcp(await res.json());
}

/** Incidents begun or still open in the last 14 days, resolved ones included. */
async function gcpHistory() {
  const res = await fetchRaw(GCP_INCIDENTS, { revalidate: REVALIDATE, timeoutMs: 10_000 });
  const cutoff = new Date(Date.now() - 14 * 86_400_000).toISOString();
  return gcpIncidents(await res.json(), (i) => !i.end || (isoOrNull(i.begin) ?? '') >= cutoff);
}

/* ---------- Registry ---------- */

const statuspageSource = (base: string) => ({ load: statuspage(base), history: statuspageHistory(base) });

export const PROVIDERS: ProviderDef[] = [
  { id: 'aws', name: 'AWS', category: 'Cloud', pageUrl: 'https://health.aws.amazon.com/health/status', load: aws },
  { id: 'azure', name: 'Microsoft Azure', category: 'Cloud', pageUrl: 'https://azure.status.microsoft/en-us/status', load: azure },
  { id: 'gcp', name: 'Google Cloud', category: 'Cloud', pageUrl: 'https://status.cloud.google.com/', load: gcp, history: gcpHistory },
  { id: 'cloudflare', name: 'Cloudflare', category: 'Cloud', pageUrl: 'https://www.cloudflarestatus.com', ...statuspageSource('https://www.cloudflarestatus.com') },
  { id: 'github', name: 'GitHub', category: 'Dev & hosting', pageUrl: 'https://www.githubstatus.com', ...statuspageSource('https://www.githubstatus.com') },
  { id: 'vercel', name: 'Vercel', category: 'Dev & hosting', pageUrl: 'https://www.vercel-status.com', ...statuspageSource('https://www.vercel-status.com') },
  { id: 'openai', name: 'OpenAI', category: 'AI', pageUrl: 'https://status.openai.com', ...statuspageSource('https://status.openai.com') },
  { id: 'anthropic', name: 'Anthropic', category: 'AI', pageUrl: 'https://status.claude.com', ...statuspageSource('https://status.claude.com') },
  { id: 'discord', name: 'Discord', category: 'Communication', pageUrl: 'https://discordstatus.com', ...statuspageSource('https://discordstatus.com') },
  { id: 'zoom', name: 'Zoom', category: 'Communication', pageUrl: 'https://status.zoom.us', ...statuspageSource('https://status.zoom.us') },
];

export async function getProviders(): Promise<ProviderStatus[]> {
  return Promise.all(
    PROVIDERS.map(async ({ id, name, category, pageUrl, load }) => {
      try {
        return { id, name, category, pageUrl, ...(await load()) };
      } catch (error) {
        console.error(`[outages] ${id}`, error);
        return {
          id,
          name,
          category,
          pageUrl,
          level: 'unknown' as const,
          description: 'Status unavailable',
          incidents: [],
          error: error instanceof Error ? error.message : String(error),
        };
      }
    })
  );
}

/** Recent incidents of every provider, for the daily cron. A failing provider is reported, not thrown. */
export async function getIncidentHistory(): Promise<{ providerId: string; incidents: Incident[]; error?: string }[]> {
  return Promise.all(
    PROVIDERS.map(async ({ id, load, history }) => {
      try {
        return { providerId: id, incidents: history ? await history() : (await load()).incidents };
      } catch (error) {
        return { providerId: id, incidents: [], error: error instanceof Error ? error.message : String(error) };
      }
    })
  );
}
