import { NextRequest, NextResponse } from 'next/server';
import {
  DEFAULT_GROUP,
  getGroup,
  type SatelliteOMM,
  type SatellitesResponse,
} from '../../lib/satellite-groups';

// CelesTrak refreshes GP data about every 2 hours and blocks clients that
// download the same data more often. We cache on three levels:
// 1. Vercel CDN (s-maxage) per ?group= URL
// 2. Next data cache (fetch revalidate) for responses under 2 MB
// 3. In-memory per serverless instance, also used as stale fallback on errors
const REVALIDATE_SECONDS = 2 * 60 * 60;
const CELESTRAK_URL = 'https://celestrak.org/NORAD/elements/gp.php';

const memoryCache = new Map<string, { at: number; body: SatellitesResponse }>();

const KEYS: (keyof SatelliteOMM)[] = [
  'OBJECT_NAME', 'OBJECT_ID', 'EPOCH', 'MEAN_MOTION', 'ECCENTRICITY', 'INCLINATION',
  'RA_OF_ASC_NODE', 'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'EPHEMERIS_TYPE',
  'CLASSIFICATION_TYPE', 'NORAD_CAT_ID', 'ELEMENT_SET_NO', 'REV_AT_EPOCH',
  'BSTAR', 'MEAN_MOTION_DOT', 'MEAN_MOTION_DDOT',
];

function pick(raw: Record<string, unknown>): SatelliteOMM | null {
  if (typeof raw.OBJECT_NAME !== 'string' || typeof raw.MEAN_MOTION !== 'number') return null;
  const out: Record<string, unknown> = {};
  for (const k of KEYS) out[k] = raw[k];
  return out as unknown as SatelliteOMM;
}

function cacheHeaders(maxAge: number) {
  return {
    'Cache-Control': `public, s-maxage=${maxAge}, stale-while-revalidate=86400`,
  };
}

export async function GET(request: NextRequest) {
  const groupId = request.nextUrl.searchParams.get('group') ?? DEFAULT_GROUP;
  const group = getGroup(groupId);
  if (!group) {
    return NextResponse.json({ error: 'Unknown group' }, { status: 400 });
  }

  const cached = memoryCache.get(group.id);
  if (cached && Date.now() - cached.at < REVALIDATE_SECONDS * 1000) {
    return NextResponse.json(cached.body, { headers: cacheHeaders(REVALIDATE_SECONDS) });
  }

  try {
    const url = `${CELESTRAK_URL}?GROUP=${encodeURIComponent(group.id)}&FORMAT=json`;
    const res = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`CelesTrak responded ${res.status}`);

    // CelesTrak answers plain text (not JSON) when it rate-limits a client.
    const text = await res.text();
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error(`CelesTrak returned non-JSON: ${text.slice(0, 120)}`);
    }
    if (!Array.isArray(raw)) throw new Error('Unexpected CelesTrak payload');

    const all = raw
      .map((r) => pick(r as Record<string, unknown>))
      .filter((s): s is SatelliteOMM => s !== null);
    const satellites = group.limit ? all.slice(0, group.limit) : all;

    const body: SatellitesResponse = {
      group: group.id,
      count: satellites.length,
      total: all.length,
      fetchedAt: new Date().toISOString(),
      satellites,
    };
    memoryCache.set(group.id, { at: Date.now(), body });
    return NextResponse.json(body, { headers: cacheHeaders(REVALIDATE_SECONDS) });
  } catch (error) {
    console.error(`satellites API (${group.id}):`, error);
    // Serve stale data rather than nothing, but only briefly at the CDN.
    if (cached) {
      return NextResponse.json(cached.body, { headers: cacheHeaders(300) });
    }
    return NextResponse.json(
      { error: 'Satellite data is temporarily unavailable' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
