import { NextResponse } from 'next/server';
import { fetchAllSolarData } from '../../lib/nasa-api';
import { cache, CACHE_KEYS, CACHE_TTL } from '../../lib/cache';
import { SolarData } from '../../types/nasa';

export async function GET() {
  try {
    // Check cache first
    const cachedData = cache.get<SolarData>(CACHE_KEYS.SOLAR_DATA);
    const metadata = cache.getMetadata(CACHE_KEYS.SOLAR_DATA);

    if (cachedData && metadata) {
      return NextResponse.json({
        data: cachedData,
        cached: true,
        cachedAt: new Date(metadata.cachedAt).toISOString(),
        expiresAt: new Date(metadata.expiresAt).toISOString(),
      });
    }

    // Fetch fresh data from NASA API
    const solarData = await fetchAllSolarData(30);

    // Store in cache
    cache.set(CACHE_KEYS.SOLAR_DATA, solarData, CACHE_TTL.SOLAR_DATA);
    const newMetadata = cache.getMetadata(CACHE_KEYS.SOLAR_DATA);

    return NextResponse.json({
      data: solarData,
      cached: false,
      cachedAt: newMetadata ? new Date(newMetadata.cachedAt).toISOString() : null,
      expiresAt: newMetadata ? new Date(newMetadata.expiresAt).toISOString() : null,
    });
  } catch (error) {
    console.error('Error in solar-data API route:', error);
    return NextResponse.json(
      { error: 'Failed to fetch solar data' },
      { status: 500 }
    );
  }
}
