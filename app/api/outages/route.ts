import { NextResponse } from 'next/server';
import { getOutagesReport } from '../../lib/outages';
import { persistAfterResponse } from '../../lib/server/db/background';
import { saveOutagesReport } from '../../lib/server/db/persist';

export const revalidate = 180;

export async function GET() {
  const report = await getOutagesReport();
  persistAfterResponse('outage incidents', () => saveOutagesReport(report));
  const allFailed = report.providers.every((p) => p.error) && !report.kev && !report.internet;
  return NextResponse.json(allFailed ? { error: 'Outage sources unavailable' } : report, {
    status: allFailed ? 502 : 200,
    headers: { 'Cache-Control': 'public, s-maxage=180, stale-while-revalidate=600' },
  });
}
