import 'server-only';

import { after } from 'next/server';
import { isDbEnabled } from './client';

/**
 * Saves data after the response is sent, so the database never slows a page down.
 * A database failure is logged and never breaks the request.
 */
/**
 * Minimum gap between two saves of the same label on one server instance.
 * Upstream data changes every few minutes at most, and the daily cron is the source of truth:
 * without this, a script hitting a page with random query strings (CDN cache miss)
 * would trigger one database write per request and keep Neon compute awake.
 */
const MIN_INTERVAL_MS = 10 * 60 * 1000;
const lastRun = new Map<string, number>();

export function persistAfterResponse(label: string, task: () => Promise<unknown>) {
  if (!isDbEnabled) return;
  const now = Date.now();
  if (now - (lastRun.get(label) ?? 0) < MIN_INTERVAL_MS) return;
  lastRun.set(label, now);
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
