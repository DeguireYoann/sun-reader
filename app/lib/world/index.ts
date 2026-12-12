import 'server-only';

import { getDisasters, getHeadlines, getNaturalEvents, getQuakes } from './sources';
import type { WorldReport } from './types';

export type * from './types';

function safe<T>(name: string, p: Promise<T>): Promise<T | null> {
  return p.catch((e: unknown) => {
    console.error(`[world] ${name}`, e);
    return null;
  });
}

export async function getWorldReport(): Promise<WorldReport> {
  const [quakes, natural, disasters, headlines] = await Promise.all([
    safe('usgs', getQuakes()),
    safe('eonet', getNaturalEvents()),
    safe('gdacs', getDisasters()),
    safe('gdelt', getHeadlines()),
  ]);
  const errors = [
    ...(quakes ? [] : ['USGS']),
    ...(natural ? [] : ['NASA EONET']),
    ...(disasters ? [] : ['GDACS']),
    ...(headlines ? [] : ['GDELT']),
  ];
  return { updatedAt: new Date().toISOString(), quakes, natural, disasters, headlines, errors };
}
