import { NextResponse } from 'next/server';
import { getIssTrack } from '../../../lib/space/iss';

export async function GET() {
  try {
    const track = await getIssTrack();
    return NextResponse.json(track, {
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
    });
  } catch (error) {
    console.error('[api/iss/track]', error);
    return NextResponse.json({ error: 'ISS track unavailable' }, { status: 502 });
  }
}
