import { CMEEvent, SolarFlare, GeomagneticStorm, SolarData, NASANotification, NotificationType } from '../types/nasa';

const NASA_API_KEY = process.env.NEXT_PUBLIC_NASA_API || process.env.NASA_API || 'DEMO_KEY';
const BASE_URL = 'https://api.nasa.gov/DONKI';

function getDateRange(days: number = 30): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);

  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  };
}

export async function fetchCME(days: number = 30): Promise<CMEEvent[]> {
  const { startDate, endDate } = getDateRange(days);

  try {
    const response = await fetch(
      `${BASE_URL}/CME?startDate=${startDate}&endDate=${endDate}&api_key=${NASA_API_KEY}`
    );

    if (!response.ok) {
      throw new Error(`CME API error: ${response.status}`);
    }

    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error('Error fetching CME data:', error);
    return [];
  }
}

export async function fetchSolarFlares(days: number = 30): Promise<SolarFlare[]> {
  const { startDate, endDate } = getDateRange(days);

  try {
    const response = await fetch(
      `${BASE_URL}/FLR?startDate=${startDate}&endDate=${endDate}&api_key=${NASA_API_KEY}`
    );

    if (!response.ok) {
      throw new Error(`Solar Flare API error: ${response.status}`);
    }

    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error('Error fetching Solar Flare data:', error);
    return [];
  }
}

export async function fetchGeomagneticStorms(days: number = 30): Promise<GeomagneticStorm[]> {
  const { startDate, endDate } = getDateRange(days);

  try {
    const response = await fetch(
      `${BASE_URL}/GST?startDate=${startDate}&endDate=${endDate}&api_key=${NASA_API_KEY}`
    );

    if (!response.ok) {
      throw new Error(`Geomagnetic Storm API error: ${response.status}`);
    }

    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error('Error fetching Geomagnetic Storm data:', error);
    return [];
  }
}

export async function fetchAllSolarData(days: number = 30): Promise<SolarData> {
  const [cme, flares, storms] = await Promise.all([
    fetchCME(days),
    fetchSolarFlares(days),
    fetchGeomagneticStorms(days),
  ]);

  return {
    cme,
    flares,
    storms,
    lastUpdated: new Date().toISOString(),
  };
}

export function formatEventDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getFlareClass(classType: string): 'low' | 'medium' | 'high' | 'extreme' {
  if (classType.startsWith('X')) return 'extreme';
  if (classType.startsWith('M')) return 'high';
  if (classType.startsWith('C')) return 'medium';
  return 'low';
}

export function getKpIndexLevel(kpIndex: number): 'low' | 'medium' | 'high' | 'extreme' {
  if (kpIndex >= 8) return 'extreme';
  if (kpIndex >= 6) return 'high';
  if (kpIndex >= 4) return 'medium';
  return 'low';
}

export async function fetchNotifications(
  days: number = 10,
  type: NotificationType = 'all'
): Promise<NASANotification[]> {
  const { startDate, endDate } = getDateRange(days);

  try {
    const response = await fetch(
      `${BASE_URL}/notifications?startDate=${startDate}&endDate=${endDate}&type=${type}&api_key=${NASA_API_KEY}`
    );

    if (!response.ok) {
      throw new Error(`Notifications API error: ${response.status}`);
    }

    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}

export function getNotificationTypeColor(type: string): string {
  switch (type) {
    case 'FLR':
      return 'var(--sun-orange)';
    case 'CME':
      return 'var(--neon-pink)';
    case 'GST':
      return 'var(--neon-violet)';
    case 'SEP':
      return 'var(--sun-yellow)';
    case 'IPS':
      return 'var(--neon-blue)';
    default:
      return 'var(--neon-blue)';
  }
}

export function parseNotificationSummary(body: string): string {
  // Extract first meaningful line from the notification body
  const lines = body.split('\n').filter(line => line.trim());
  if (lines.length > 0) {
    // Remove "## " markdown headers and clean up
    let summary = lines[0].replace(/^##\s*/, '').trim();
    // Limit to 150 chars
    if (summary.length > 150) {
      summary = summary.substring(0, 147) + '...';
    }
    return summary;
  }
  return 'New solar activity notification';
}
