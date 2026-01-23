import { NextRequest, NextResponse } from 'next/server';
import { fetchNotifications } from '../../lib/nasa-api';
import { cache, CACHE_KEYS, CACHE_TTL } from '../../lib/cache';
import { NASANotification, NotificationType } from '../../types/nasa';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '10', 10);
    const type = (searchParams.get('type') || 'all') as NotificationType;

    // Create a unique cache key based on parameters
    const cacheKey = `${CACHE_KEYS.NOTIFICATIONS}-${days}-${type}`;

    // Check cache first
    const cachedData = cache.get<NASANotification[]>(cacheKey);
    const metadata = cache.getMetadata(cacheKey);

    if (cachedData && metadata) {
      return NextResponse.json({
        data: cachedData,
        cached: true,
        cachedAt: new Date(metadata.cachedAt).toISOString(),
        expiresAt: new Date(metadata.expiresAt).toISOString(),
      });
    }

    // Fetch fresh data from NASA API
    const notifications = await fetchNotifications(days, type);

    // Store in cache
    cache.set(cacheKey, notifications, CACHE_TTL.NOTIFICATIONS);
    const newMetadata = cache.getMetadata(cacheKey);

    return NextResponse.json({
      data: notifications,
      cached: false,
      cachedAt: newMetadata ? new Date(newMetadata.cachedAt).toISOString() : null,
      expiresAt: newMetadata ? new Date(newMetadata.expiresAt).toISOString() : null,
    });
  } catch (error) {
    console.error('Error in notifications API route:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}
