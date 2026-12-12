import { NextResponse } from 'next/server';
import { getWorldReport } from '../../lib/world';

export const revalidate = 300;

export async function GET() {
  const report = await getWorldReport();
  const allFailed = !report.quakes && !report.natural && !report.disasters && !report.headlines;
  return NextResponse.json(allFailed ? { error: 'World event sources unavailable' } : report, {
    status: allFailed ? 502 : 200,
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' },
  });
}
