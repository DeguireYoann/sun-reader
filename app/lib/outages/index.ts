import 'server-only';

import { getInternetOutages, getKev } from './cyber';
import { getProviders } from './providers';
import type { OutagesReport } from './types';

export type * from './types';

export async function getOutagesReport(): Promise<OutagesReport> {
  const [providers, kev, internet] = await Promise.all([
    getProviders(),
    getKev().catch((e: unknown) => {
      console.error('[outages] kev', e);
      return null;
    }),
    getInternetOutages().catch((e: unknown) => {
      console.error('[outages] ioda', e);
      return null;
    }),
  ]);
  const errors = [
    ...providers.filter((p) => p.error).map((p) => p.name),
    ...(kev ? [] : ['CISA KEV']),
    ...(internet ? [] : ['IODA']),
  ];
  return { updatedAt: new Date().toISOString(), providers, kev, internet, errors };
}
