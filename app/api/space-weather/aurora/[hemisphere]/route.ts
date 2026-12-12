import { NextResponse } from 'next/server';
import { AURORA_IMAGES } from '../../../../lib/space/space-weather';

/** Same-origin proxy for NOAA OVATION aurora images, so the CSP can keep img-src 'self'. */
export async function GET(_req: Request, { params }: { params: Promise<{ hemisphere: string }> }) {
  const { hemisphere } = await params;
  if (hemisphere !== 'north' && hemisphere !== 'south') {
    return NextResponse.json({ error: 'hemisphere must be north or south' }, { status: 400 });
  }
  try {
    const res = await fetch(AURORA_IMAGES[hemisphere], {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok || !type.startsWith('image/')) throw new Error(`NOAA image ${res.status} ${type}`);
    return new NextResponse(await res.arrayBuffer(), {
      headers: {
        'Content-Type': type,
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[api/space-weather/aurora]', error);
    return NextResponse.json({ error: 'Aurora image unavailable' }, { status: 502 });
  }
}
