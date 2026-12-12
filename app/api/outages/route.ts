import { NextResponse } from 'next/server';
import { getOutagesReport } from '../../lib/outages';

export const revalidate = 180;

export async function GET() {
  const report = await getOutagesReport();
  const allFailed = report.providers.every((p) => p.error) && !report.kev && !report.internet;
  return NextResponse.json(allFailed ? { error: 'Outage sources unavailable' } : report, {
    status: allFailed ? 502 : 200,
    headers: { 'Cache-Control': 'public, s-maxage=180, stale-while-revalidate=600' },
  });
}
