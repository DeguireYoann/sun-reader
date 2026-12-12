import { NextResponse } from 'next/server';
import { getIssNow } from '../../lib/space/iss';

export async function GET() {
  try {
    const position = await getIssNow();
    return NextResponse.json(position, {
      headers: { 'Cache-Control': 'public, s-maxage=5, stale-while-revalidate=10' },
    });
  } catch (error) {
    console.error('[api/iss]', error);
    return NextResponse.json({ error: 'ISS position unavailable' }, { status: 502 });
  }
}
