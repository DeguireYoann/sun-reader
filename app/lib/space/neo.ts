import { fetchJson, toNumber } from './http';

// Server-only key: never expose through NEXT_PUBLIC_*.
const NASA_API_KEY = process.env.NASA_API || 'DEMO_KEY';
const FEED_URL = 'https://api.nasa.gov/neo/rest/v1/feed';

export interface Asteroid {
  id: string;
  name: string;
  jplUrl: string | null;
  hazardous: boolean;
  diameterMinM: number;
  diameterMaxM: number;
  approachIso: string;
  velocityKms: number;
  missKm: number;
  missLunar: number;
}

export interface AsteroidFeed {
  startDate: string;
  endDate: string;
  asteroids: Asteroid[]; // sorted by approach time
}

type Raw = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function ymd(d: Date) {
  return d.toISOString().slice(0, 10);
}

function parse(o: Raw): Asteroid | null {
  const ca = Array.isArray(o.close_approach_data)
    ? o.close_approach_data.find((c: Raw) => c?.orbiting_body === 'Earth') ?? o.close_approach_data[0]
    : null;
  const epoch = toNumber(ca?.epoch_date_close_approach);
  const missKm = toNumber(ca?.miss_distance?.kilometers);
  if (!ca || epoch === null || missKm === null || typeof o.id !== 'string') return null;
  const url = typeof o.nasa_jpl_url === 'string' ? o.nasa_jpl_url.replace(/^http:/, 'https:') : null;
  return {
    id: o.id,
    name: String(o.name ?? o.id).replace(/[()]/g, '').trim(),
    jplUrl: url && url.startsWith('https://') ? url : null,
    hazardous: o.is_potentially_hazardous_asteroid === true,
    diameterMinM: toNumber(o.estimated_diameter?.meters?.estimated_diameter_min) ?? 0,
    diameterMaxM: toNumber(o.estimated_diameter?.meters?.estimated_diameter_max) ?? 0,
    approachIso: new Date(epoch).toISOString(),
    velocityKms: toNumber(ca.relative_velocity?.kilometers_per_second) ?? 0,
    missKm,
    missLunar: toNumber(ca.miss_distance?.lunar) ?? missKm / 384_400,
  };
}

/** Near-Earth objects approaching from today through today + (days - 1). days must be 1-7 (NeoWs limit). */
export async function getAsteroids(days: number): Promise<AsteroidFeed> {
  if (!Number.isInteger(days) || days < 1 || days > 7) throw new Error('days must be 1-7');
  const start = new Date();
  const end = new Date(start.getTime() + (days - 1) * 86_400_000);
  const startDate = ymd(start);
  const endDate = ymd(end);
  const json = await fetchJson<Raw>(
    `${FEED_URL}?start_date=${startDate}&end_date=${endDate}&api_key=${encodeURIComponent(NASA_API_KEY)}`,
    { revalidate: 3600, timeoutMs: 10000 }
  );
  const asteroids = Object.values((json?.near_earth_objects ?? {}) as Record<string, Raw[]>)
    .flat()
    .map(parse)
    .filter((a): a is Asteroid => a !== null)
    .sort((a, b) => a.approachIso.localeCompare(b.approachIso));
  return { startDate, endDate, asteroids };
}
