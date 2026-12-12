import { fetchJson, toNumber } from './http';

const SWPC = 'https://services.swpc.noaa.gov';
export const AURORA_IMAGES = {
  north: `${SWPC}/images/animations/ovation/north/latest.jpg`,
  south: `${SWPC}/images/animations/ovation/south/latest.jpg`,
};

export interface KpPoint {
  time: string; // ISO
  kp: number;
  kind: 'observed' | 'estimated' | 'predicted';
}

export interface ScaleLevel {
  scale: number; // 0-5
  text: string;
}

export interface SpaceWeather {
  kpNow: { time: string; kp: number } | null;
  kpHistory: KpPoint[]; // last 7 days, 3-hour values
  kpForecast: KpPoint[]; // next 3 days, 3-hour values
  scales: { G: ScaleLevel; S: ScaleLevel; R: ScaleLevel } | null;
  solarWind: {
    time: string;
    speed: number | null; // km/s
    density: number | null; // p/cm3
    bt: number | null; // nT
    bz: number | null; // nT
    speedSeries: { time: string; value: number }[]; // last 24h, downsampled
    bzSeries: { time: string; value: number }[];
  } | null;
  errors: string[];
  updatedAt: string;
}

type Row = Record<string, unknown>;

/** SWPC serves both header+rows arrays and arrays of objects; normalize to objects. */
function toRows(json: unknown): Row[] {
  if (!Array.isArray(json) || json.length === 0) return [];
  if (Array.isArray(json[0])) {
    const [header, ...rest] = json as unknown[][];
    return rest.map((r) => Object.fromEntries(header.map((k, i) => [String(k), r[i]])));
  }
  return json.filter((r): r is Row => typeof r === 'object' && r !== null);
}

/** SWPC timestamps are UTC without a zone ("2026-12-12 00:00:00.000"). */
function toIso(v: unknown): string | null {
  if (typeof v !== 'string' || !v) return null;
  let s = v.trim().replace(' ', 'T');
  if (!/[zZ]|[+-]\d\d:?\d\d$/.test(s)) s += 'Z';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function kindOf(v: unknown): KpPoint['kind'] {
  return v === 'predicted' ? 'predicted' : v === 'estimated' ? 'estimated' : 'observed';
}

function downsample<T>(arr: T[], max: number): T[] {
  if (arr.length <= max) return arr;
  const step = arr.length / max;
  return Array.from({ length: max }, (_, i) => arr[Math.floor(i * step)]);
}

async function getKpNow() {
  const rows = toRows(await fetchJson(`${SWPC}/json/planetary_k_index_1m.json`, { revalidate: 120 }));
  for (let i = rows.length - 1; i >= 0; i--) {
    const time = toIso(rows[i].time_tag);
    const kp = toNumber(rows[i].estimated_kp) ?? toNumber(rows[i].kp_index);
    if (time && kp !== null) return { time, kp };
  }
  return null;
}

async function getKpHistory(): Promise<KpPoint[]> {
  const rows = toRows(await fetchJson(`${SWPC}/products/noaa-planetary-k-index.json`, { revalidate: 600 }));
  return rows.flatMap((r) => {
    const time = toIso(r.time_tag);
    const kp = toNumber(r.Kp ?? r.kp ?? r.kp_index);
    return time && kp !== null ? [{ time, kp, kind: 'observed' as const }] : [];
  });
}

async function getKpForecast(): Promise<KpPoint[]> {
  const rows = toRows(await fetchJson(`${SWPC}/products/noaa-planetary-k-index-forecast.json`, { revalidate: 900 }));
  const now = Date.now();
  return rows.flatMap((r) => {
    const time = toIso(r.time_tag);
    const kp = toNumber(r.kp ?? r.Kp);
    if (!time || kp === null || r.observed !== 'predicted' || Date.parse(time) < now - 3 * 3600_000) return [];
    return [{ time, kp, kind: kindOf(r.observed) }];
  });
}

async function getScales(): Promise<SpaceWeather['scales']> {
  const json = await fetchJson<Record<string, Record<string, { Scale?: unknown; Text?: unknown }>>>(
    `${SWPC}/products/noaa-scales.json`,
    { revalidate: 300 }
  );
  const cur = json?.['0'];
  if (!cur) return null;
  const lvl = (k: 'G' | 'S' | 'R'): ScaleLevel => ({
    scale: toNumber(cur[k]?.Scale) ?? 0,
    text: typeof cur[k]?.Text === 'string' && cur[k].Text ? String(cur[k].Text) : 'none',
  });
  return { G: lvl('G'), S: lvl('S'), R: lvl('R') };
}

async function getSolarWind(): Promise<SpaceWeather['solarWind']> {
  const [plasma, mag] = await Promise.all([
    fetchJson(`${SWPC}/products/solar-wind/plasma-1-day.json`, { revalidate: 120 }).then(toRows),
    fetchJson(`${SWPC}/products/solar-wind/mag-1-day.json`, { revalidate: 120 }).then(toRows),
  ]);
  const speedSeries = plasma.flatMap((r) => {
    const time = toIso(r.time_tag);
    const value = toNumber(r.speed);
    return time && value !== null ? [{ time, value }] : [];
  });
  const bzSeries = mag.flatMap((r) => {
    const time = toIso(r.time_tag);
    const value = toNumber(r.bz_gsm);
    return time && value !== null ? [{ time, value }] : [];
  });
  const lastPlasma = [...plasma].reverse().find((r) => toNumber(r.speed) !== null);
  const lastMag = [...mag].reverse().find((r) => toNumber(r.bz_gsm) !== null);
  if (!lastPlasma && !lastMag) return null;
  return {
    time: toIso(lastPlasma?.time_tag ?? lastMag?.time_tag) ?? new Date().toISOString(),
    speed: toNumber(lastPlasma?.speed),
    density: toNumber(lastPlasma?.density),
    bt: toNumber(lastMag?.bt),
    bz: toNumber(lastMag?.bz_gsm),
    speedSeries: downsample(speedSeries, 144),
    bzSeries: downsample(bzSeries, 144),
  };
}

/** Fetches every SWPC feed independently so one failing source never blanks the whole page. */
export async function getSpaceWeather(): Promise<SpaceWeather> {
  const errors: string[] = [];
  const settle = async <T>(label: string, p: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await p;
    } catch (e) {
      console.error(`[space-weather] ${label}:`, e);
      errors.push(label);
      return fallback;
    }
  };
  const [kpNow, kpHistory, kpForecast, scales, solarWind] = await Promise.all([
    settle('Kp (live)', getKpNow(), null),
    settle('Kp (7 days)', getKpHistory(), []),
    settle('Kp forecast', getKpForecast(), []),
    settle('NOAA scales', getScales(), null),
    settle('Solar wind', getSolarWind(), null),
  ]);
  return { kpNow, kpHistory, kpForecast, scales, solarWind, errors, updatedAt: new Date().toISOString() };
}

export function kpLevel(kp: number): { label: string; color: string; g: string } {
  if (kp >= 9) return { label: 'Extreme storm', color: 'var(--sun-red)', g: 'G5' };
  if (kp >= 8) return { label: 'Severe storm', color: 'var(--sun-red)', g: 'G4' };
  if (kp >= 7) return { label: 'Strong storm', color: 'var(--sun-orange)', g: 'G3' };
  if (kp >= 6) return { label: 'Moderate storm', color: 'var(--sun-orange)', g: 'G2' };
  if (kp >= 5) return { label: 'Minor storm', color: 'var(--sun-yellow)', g: 'G1' };
  if (kp >= 4) return { label: 'Active', color: 'var(--neon-violet)', g: 'G0' };
  return { label: 'Quiet', color: 'var(--neon-blue)', g: 'G0' };
}

/** Rough lowest geomagnetic latitude where aurora may be seen overhead for a given Kp (NOAA rule of thumb). */
export function auroraLatitude(kp: number): number {
  const table = [66.5, 64.5, 62.4, 60.4, 58.3, 56.3, 54.2, 52.2, 50.1, 48.1];
  return table[Math.max(0, Math.min(9, Math.round(kp)))];
}
