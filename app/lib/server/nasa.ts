import 'server-only';

import {
  CMEEvent,
  SolarFlare,
  GeomagneticStorm,
  SolarData,
  NASANotification,
  NotificationType,
} from '../../types/nasa';
import { safeUrl } from '../safe-url';

// Server-only: never expose this key with a NEXT_PUBLIC_ prefix.
const NASA_API_KEY = process.env.NASA_API || 'DEMO_KEY';
const BASE_URL = 'https://api.nasa.gov/DONKI';

/** Upstream responses are cached by Next's data cache for this many seconds. */
export const NASA_REVALIDATE_SECONDS = 300;

function getDateRange(days: number): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);

  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  };
}

async function fetchDonki<T>(path: string, params: Record<string, string>): Promise<T[]> {
  const url = new URL(`${BASE_URL}/${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('api_key', NASA_API_KEY);

  try {
    const response = await fetch(url, {
      next: { revalidate: NASA_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      throw new Error(`DONKI ${path} error: ${response.status}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    // Log without the URL so the API key never ends up in logs.
    console.error(`Error fetching DONKI ${path}:`, error instanceof Error ? error.message : error);
    return [];
  }
}

export function fetchCME(days = 30): Promise<CMEEvent[]> {
  return fetchDonki<CMEEvent>('CME', getDateRange(days));
}

export function fetchSolarFlares(days = 30): Promise<SolarFlare[]> {
  return fetchDonki<SolarFlare>('FLR', getDateRange(days));
}

export function fetchGeomagneticStorms(days = 30): Promise<GeomagneticStorm[]> {
  return fetchDonki<GeomagneticStorm>('GST', getDateRange(days));
}

export async function fetchAllSolarData(days = 30): Promise<SolarData> {
  const [cme, flares, storms] = await Promise.all([
    fetchCME(days),
    fetchSolarFlares(days),
    fetchGeomagneticStorms(days),
  ]);

  return {
    cme,
    flares,
    storms,
    lastUpdated: new Date().toISOString(),
  };
}

export function fetchNotifications(
  days = 10,
  type: NotificationType = 'all'
): Promise<NASANotification[]> {
  return fetchDonki<NASANotification>('notifications', { ...getDateRange(days), type }).then((list) =>
    // Links end up in an href: keep only http(s) URLs.
    list.map((n) => ({ ...n, messageURL: safeUrl(n.messageURL) ?? '' }))
  );
}
