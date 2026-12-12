import { NextResponse } from 'next/server';
import { getSpaceWeather } from '../../lib/space/space-weather';

export async function GET() {
  const data = await getSpaceWeather();
  const allFailed = !data.kpNow && !data.kpHistory.length && !data.scales && !data.solarWind;
  return NextResponse.json(
    allFailed ? { error: 'Space weather data unavailable' } : data,
    {
      status: allFailed ? 502 : 200,
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
    }
  );
}
