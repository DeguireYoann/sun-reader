import 'server-only';

import { safeUrl } from '../safe-url';
import { fetchRaw, htmlToText, isoOrNull } from '../outages/fetch';
import type { AlertLevel, Disaster, DisasterType, Headline, NaturalCategory, NaturalEvent, Quake } from './types';

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const validLatLon = (lat: number | null, lon: number | null): lat is number =>
  lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

/* ---------- USGS earthquakes (M2.5+, past day) ---------- */

interface UsgsFeature {
  id?: string;
  properties?: { mag?: number; place?: string; time?: number; url?: string; tsunami?: number; alert?: string | null };
  geometry?: { coordinates?: number[] };
}

export function parseUsgs(raw: unknown): Quake[] {
  const features = ((raw as { features?: UsgsFeature[] })?.features ?? []) as UsgsFeature[];
  const out: Quake[] = [];
  for (const f of features) {
    const [lon, lat, depth] = f.geometry?.coordinates ?? [];
    const mag = num(f.properties?.mag);
    if (mag === null || !validLatLon(num(lat), num(lon))) continue;
    out.push({
      id: f.id ?? `${lat},${lon},${f.properties?.time}`,
      mag,
      place: f.properties?.place ?? 'Unknown location',
      time: isoOrNull(f.properties?.time) ?? '',
      lat: lat as number,
      lon: lon as number,
      depthKm: num(depth),
      tsunami: f.properties?.tsunami === 1,
      alert: f.properties?.alert ?? null,
      url: safeUrl(f.properties?.url) ?? 'https://earthquake.usgs.gov/earthquakes/map/',
    });
  }
  return out.sort((a, b) => b.mag - a.mag);
}

/** `day` for the live page; the daily cron reads `week` so a missed run is caught up. */
export async function getQuakes(window: 'day' | 'week' = 'day'): Promise<Quake[]> {
  const res = await fetchRaw(`https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_${window}.geojson`, {
    revalidate: 300,
    timeoutMs: window === 'week' ? 15_000 : 8000,
  });
  return parseUsgs(await res.json());
}

/* ---------- NASA EONET natural events (open, last 30 days) ---------- */

interface EonetEvent {
  id?: string;
  title?: string;
  link?: string;
  categories?: { id?: string; title?: string }[];
  sources?: { url?: string }[];
  geometry?: { date?: string; type?: string; coordinates?: unknown; magnitudeValue?: number | null; magnitudeUnit?: string | null }[];
}

const EONET_CATEGORIES: Record<string, NaturalCategory> = {
  wildfires: 'Wildfires',
  volcanoes: 'Volcanoes',
  severeStorms: 'Severe Storms',
  floods: 'Floods',
  seaLakeIce: 'Sea and Lake Ice',
};

/** First [lon, lat] pair found in a Point or Polygon geometry. */
function firstPoint(coords: unknown): [number, number] | null {
  if (Array.isArray(coords) && typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    return [coords[0], coords[1]];
  }
  return Array.isArray(coords) && coords.length ? firstPoint(coords[0]) : null;
}

export function parseEonet(raw: unknown): NaturalEvent[] {
  const events = ((raw as { events?: EonetEvent[] })?.events ?? []) as EonetEvent[];
  const out: NaturalEvent[] = [];
  for (const e of events) {
    const g = e.geometry?.at(-1);
    const p = firstPoint(g?.coordinates);
    if (!p || !validLatLon(p[1], p[0])) continue;
    const cat = e.categories?.[0]?.id ?? '';
    out.push({
      id: e.id ?? `${p[0]},${p[1]}`,
      title: e.title ?? 'Natural event',
      category: EONET_CATEGORIES[cat] ?? 'Other',
      date: isoOrNull(g?.date),
      lat: p[1],
      lon: p[0],
      magnitude: g?.magnitudeValue != null ? `${g.magnitudeValue} ${g.magnitudeUnit ?? ''}`.trim() : null,
      url: safeUrl(e.sources?.[0]?.url) ?? safeUrl(e.link),
    });
  }
  return out.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

/** `open` for the live page; the cron reads `all` so events closed since the last run are kept too. */
export async function getNaturalEvents(status: 'open' | 'all' = 'open'): Promise<NaturalEvent[]> {
  const res = await fetchRaw(`https://eonet.gsfc.nasa.gov/api/v3/events?status=${status}&days=30&limit=300`, {
    revalidate: 1800,
    timeoutMs: 12_000,
  });
  return parseEonet(await res.json());
}

/* ---------- GDACS disaster alerts ---------- */

interface GdacsFeature {
  geometry?: { coordinates?: unknown };
  properties?: {
    eventtype?: string;
    eventid?: number | string;
    episodeid?: number | string;
    name?: string;
    eventname?: string;
    description?: string;
    alertlevel?: string;
    country?: string;
    fromdate?: string;
    severitydata?: { severitytext?: string };
    url?: { report?: string; details?: string };
  };
}

const GDACS_TYPES = new Set(['EQ', 'TC', 'FL', 'VO', 'DR', 'WF']);

export function parseGdacs(raw: unknown): Disaster[] {
  const features = ((raw as { features?: GdacsFeature[] })?.features ?? []) as GdacsFeature[];
  const seen = new Set<string>();
  const out: Disaster[] = [];
  for (const f of features) {
    const p = f.properties ?? {};
    const pt = firstPoint(f.geometry?.coordinates);
    if (!pt || !validLatLon(pt[1], pt[0])) continue;
    const type = (GDACS_TYPES.has(p.eventtype ?? '') ? p.eventtype : 'OTHER') as DisasterType;
    const id = `${type}-${p.eventid ?? out.length}`;
    if (seen.has(id)) continue; // the feed repeats an event once per episode
    seen.add(id);
    const alert = (['Green', 'Orange', 'Red'].includes(p.alertlevel ?? '') ? p.alertlevel : 'Green') as AlertLevel;
    out.push({
      id,
      type,
      name: htmlToText(p.name ?? p.eventname ?? p.description ?? 'Event'),
      country: p.country ?? '',
      alert,
      severity: htmlToText(p.severitydata?.severitytext ?? ''),
      from: isoOrNull(p.fromdate),
      lat: pt[1],
      lon: pt[0],
      url: safeUrl(p.url?.report) ?? (p.eventid ? `https://www.gdacs.org/report.aspx?eventtype=${encodeURIComponent(type)}&eventid=${encodeURIComponent(String(p.eventid))}` : null),
    });
  }
  const rank: Record<AlertLevel, number> = { Red: 2, Orange: 1, Green: 0 };
  return out.sort((a, b) => rank[b.alert] - rank[a.alert] || (b.from ?? '').localeCompare(a.from ?? ''));
}

export async function getDisasters(): Promise<Disaster[]> {
  const res = await fetchRaw('https://www.gdacs.org/gdacsapi/api/events/geteventlist/EVENTS4APP', {
    revalidate: 900,
    timeoutMs: 12_000,
  });
  return parseGdacs(await res.json());
}

/* ---------- GDELT world headlines ---------- */

interface GdeltArticle {
  url?: string;
  title?: string;
  seendate?: string;
  domain?: string;
  sourcecountry?: string;
}

/** GDELT dates look like 20261212T170000Z. */
function gdeltDate(s: string | undefined): string | null {
  const m = s?.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.000Z` : null;
}

export function parseGdelt(raw: unknown, limit = 15): Headline[] {
  const articles = ((raw as { articles?: GdeltArticle[] })?.articles ?? []) as GdeltArticle[];
  const seen = new Set<string>();
  const out: Headline[] = [];
  for (const a of articles) {
    if (!a.url || !a.title || !safeUrl(a.url)) continue;
    const key = a.title.toLowerCase().replace(/\W+/g, ' ').trim();
    if (seen.has(key)) continue; // same wire story on many sites
    seen.add(key);
    out.push({ title: a.title, url: a.url, domain: a.domain ?? new URL(a.url).host, country: a.sourcecountry ?? '', seenAt: gdeltDate(a.seendate) });
    if (out.length >= limit) break;
  }
  return out;
}

const GDELT_QUERY =
  '(earthquake OR wildfire OR hurricane OR typhoon OR flood OR eruption OR outage OR cyberattack OR explosion OR evacuation) sourcelang:english';

export async function getHeadlines(): Promise<Headline[]> {
  const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(GDELT_QUERY)}&mode=artlist&maxrecords=75&timespan=24h&sort=datedesc&format=json`;
  // GDELT asks for at most one request every 5 s: 15 min of cache keeps us far below.
  const res = await fetchRaw(url, { revalidate: 900, timeoutMs: 12_000 });
  const text = await res.text();
  try {
    return parseGdelt(JSON.parse(text));
  } catch {
    throw new Error(`GDELT returned non-JSON: ${text.slice(0, 80)}`);
  }
}
