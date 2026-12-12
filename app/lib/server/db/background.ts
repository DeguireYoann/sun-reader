import 'server-only';

import { after } from 'next/server';
import { isDbEnabled } from './client';

/**
 * Saves data after the response is sent, so the database never slows a page down.
 * A database failure is logged and never breaks the request.
 */
export function persistAfterResponse(label: string, task: () => Promise<unknown>) {
  if (!isDbEnabled) return;
  const run = async () => {
    try {
      await task();
    } catch (error) {
      console.error(`[db] ${label}:`, error instanceof Error ? error.message : error);
    }
  };
  try {
    after(run);
  } catch {
    // Outside a request scope (should not happen): run without blocking.
    void run();
  }
}
