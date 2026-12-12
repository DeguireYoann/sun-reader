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

// Shared with the space-data routes.
export { parseIntParam } from '../space/http';
