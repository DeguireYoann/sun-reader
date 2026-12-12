import { NextRequest } from 'next/server';
import { fetchNotifications } from '../../lib/server/nasa';
import { jsonError, jsonOk, parseIntParam } from '../../lib/server/http';
import { NotificationType } from '../../types/nasa';
import { persistAfterResponse } from '../../lib/server/db/background';
import { saveNotifications } from '../../lib/server/db/persist';

const NOTIFICATION_TYPES: readonly NotificationType[] = [
  'all', 'FLR', 'SEP', 'CME', 'IPS', 'MPC', 'GST', 'RBE', 'report',
];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const days = parseIntParam(params.get('days'), { min: 1, max: 30, fallback: 10 });
  if (days === null) return jsonError('`days` must be an integer between 1 and 30', 400);

  const type = (params.get('type') ?? 'all') as NotificationType;
  if (!NOTIFICATION_TYPES.includes(type)) return jsonError('Unknown notification `type`', 400);

  try {
    const list = await fetchNotifications(days, type);
    persistAfterResponse('api/notifications', () => saveNotifications(list));
    return jsonOk(list);
  } catch (error) {
    console.error('notifications route failed:', error instanceof Error ? error.message : error);
    return jsonError('Failed to fetch notifications', 502);
  }
}
