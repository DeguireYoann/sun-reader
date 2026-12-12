import { fetchAllSolarData } from '../../lib/server/nasa';
import { jsonError, jsonOk } from '../../lib/server/http';

export async function GET() {
  try {
    return jsonOk(await fetchAllSolarData(30));
  } catch (error) {
    console.error('solar-data route failed:', error instanceof Error ? error.message : error);
    return jsonError('Failed to fetch solar data', 502);
  }
}
