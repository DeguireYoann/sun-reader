import 'server-only';

import { NextResponse } from 'next/server';

/** Lets Vercel's CDN serve the response for 5 min, then refresh it in the background. */
const CDN_CACHE = 'public, s-maxage=300, stale-while-revalidate=600';

export function jsonOk<T>(data: T) {
  return NextResponse.json(
    { data, fetchedAt: new Date().toISOString() },
    { headers: { 'Cache-Control': CDN_CACHE } }
  );
}

export function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { 'Cache-Control': 'no-store' } }
  );
}

/** Parses an integer query param, or returns null if it is missing, malformed or out of range. */
export function parseIntParam(
  value: string | null,
  { min, max, fallback }: { min: number; max: number; fallback: number }
): number | null {
  if (value === null || value === '') return fallback;
  if (!/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= min && n <= max ? n : null;
}
