import { fetchAllSolarData } from '../../lib/server/nasa';
import { jsonError, jsonOk } from '../../lib/server/http';
import { persistAfterResponse } from '../../lib/server/db/background';
import { saveSolarData } from '../../lib/server/db/persist';

export async function GET() {
  try {
    const data = await fetchAllSolarData(30);
    persistAfterResponse('api/solar-data', () => saveSolarData(data));
    return jsonOk(data);
  } catch (error) {
    console.error('solar-data route failed:', error instanceof Error ? error.message : error);
    return jsonError('Failed to fetch solar data', 502);
  }
}
