import { NextRequest, NextResponse } from 'next/server';
import { getAsteroids } from '../../lib/space/neo';
import { parseIntParam } from '../../lib/space/http';

export async function GET(request: NextRequest) {
  const days = parseIntParam(request.nextUrl.searchParams.get('days'), { min: 1, max: 7, fallback: 7 });
  if (days === null) {
    return NextResponse.json({ error: '`days` must be an integer between 1 and 7' }, { status: 400 });
  }
  try {
    const feed = await getAsteroids(days);
    return NextResponse.json(feed, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' },
    });
  } catch (error) {
    console.error('[api/asteroids]', error);
    return NextResponse.json({ error: 'Asteroid data unavailable' }, { status: 502 });
  }
}
