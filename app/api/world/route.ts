import { NextResponse } from 'next/server';
import { getWorldReport } from '../../lib/world';
import { persistAfterResponse } from '../../lib/server/db/background';
import { saveWorldEvents } from '../../lib/server/db/persist';

export const revalidate = 300;

export async function GET() {
  const report = await getWorldReport();
  persistAfterResponse('world events', () => saveWorldEvents(report));
  const allFailed = !report.quakes && !report.natural && !report.disasters && !report.headlines;
  return NextResponse.json(allFailed ? { error: 'World event sources unavailable' } : report, {
    status: allFailed ? 502 : 200,
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' },
  });
}
