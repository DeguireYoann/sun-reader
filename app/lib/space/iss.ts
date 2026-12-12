import { fetchJson, toNumber } from './http';

const ISS_URL = 'https://api.wheretheiss.at/v1/satellites/25544';

export interface IssPosition {
  latitude: number;
  longitude: number;
  altitude: number; // km
  velocity: number; // km/h
  visibility: 'daylight' | 'eclipsed' | 'unknown';
  timestamp: number; // unix seconds
}

type Raw = Record<string, unknown>;

function parse(r: Raw): IssPosition | null {
  const latitude = toNumber(r.latitude);
  const longitude = toNumber(r.longitude);
  const timestamp = toNumber(r.timestamp);
  if (latitude === null || longitude === null || timestamp === null) return null;
  return {
    latitude,
    longitude,
    altitude: toNumber(r.altitude) ?? 0,
    velocity: toNumber(r.velocity) ?? 0,
    visibility: r.visibility === 'daylight' || r.visibility === 'eclipsed' ? r.visibility : 'unknown',
    timestamp,
  };
}

export async function getIssNow(): Promise<IssPosition> {
  const pos = parse(await fetchJson<Raw>(ISS_URL, { revalidate: 5, timeoutMs: 5000 }));
  if (!pos) throw new Error('Unexpected ISS payload');
  return pos;
}

/**
 * Ground track from 45 min ago to 90 min ahead (~1.4 orbits), sampled every 7.5 min.
 * Timestamps are aligned to 5 minutes so the upstream response stays cacheable.
 */
export async function getIssTrack(): Promise<IssPosition[]> {
  const step = 450;
  const base = Math.floor(Date.now() / 300_000) * 300;
  const ts = Array.from({ length: 19 }, (_, i) => base - 2700 + i * step);
  const chunks = [ts.slice(0, 10), ts.slice(10)];
  const results = await Promise.all(
    chunks.map((c) =>
      fetchJson<Raw[]>(`${ISS_URL}/positions?timestamps=${c.join(',')}&units=kilometers`, { revalidate: 300 })
    )
  );
  return results
    .flat()
    .map(parse)
    .filter((p): p is IssPosition => p !== null)
    .sort((a, b) => a.timestamp - b.timestamp);
}
