import { SolarData, NASANotification, NotificationType } from '../types/nasa';

interface SolarDataResponse {
  data: SolarData;
  fetchedAt: string;
}

interface NotificationsResponse {
  data: NASANotification[];
  fetchedAt: string;
}

export async function fetchSolarDataFromAPI(): Promise<SolarData> {
  const response = await fetch('/api/solar-data');

  if (!response.ok) {
    throw new Error(`Failed to fetch solar data: ${response.status}`);
  }

  const result: SolarDataResponse = await response.json();
  return result.data;
}

export async function fetchNotificationsFromAPI(
  days: number = 10,
  type: NotificationType = 'all'
): Promise<NASANotification[]> {
  const params = new URLSearchParams({
    days: days.toString(),
    type,
  });

  const response = await fetch(`/api/notifications?${params}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch notifications: ${response.status}`);
  }

  const result: NotificationsResponse = await response.json();
  return result.data;
}
