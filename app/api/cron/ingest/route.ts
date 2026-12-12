import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { isDbEnabled } from '../../../lib/server/db/client';
import {
  purgeOldSnapshots,
  recordSnapshot,
  saveAsteroids,
  saveInternetOutages,
  saveKev,
  saveNotifications,
  saveOutageIncidents,
  saveSolarData,
  saveSpaceWeather,
  saveWorldEvents,
} from '../../../lib/server/db/persist';
import { getDisasters, getNaturalEvents, getQuakes } from '../../../lib/world/sources';
import { getIncidentHistory } from '../../../lib/outages/providers';
import { getInternetOutageEvents, getKevCatalog } from '../../../lib/outages/cyber';
import { fetchAllSolarData, fetchNotifications } from '../../../lib/server/nasa';
import { getSpaceWeather } from '../../../lib/space/space-weather';
import { getAsteroids } from '../../../lib/space/neo';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Without the secret set, the route stays closed. */
function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Daily: pulls every space-weather, Earth-event and outage source and stores it, even when nobody visits the site. */
export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isDbEnabled) {
    return NextResponse.json({ error: 'DATABASE_URL is not set' }, { status: 503 });
  }

  const steps: Record<string, () => Promise<unknown>> = {
    // 7-day windows overlap the previous runs, so a missed day is caught up.
    donki: async () => {
      const { cme, flares, storms } = await fetchAllSolarData(7);
      await Promise.all([saveSolarData({ cme, flares, storms }), recordSnapshot('nasa-donki', { cme, flares, storms })]);
      return cme.length + flares.length + storms.length;
    },
    notifications: async () => {
      const list = await fetchNotifications(7, 'all');
      await saveNotifications(list);
      return list.length;
    },
    spaceWeather: async () => {
      const sw = await getSpaceWeather();
      // Drop run-specific fields so the snapshot hash only changes when the data does.
      await Promise.all([saveSpaceWeather(sw), recordSnapshot('noaa-swpc', { ...sw, updatedAt: undefined, errors: undefined })]);
      return sw.kpHistory.length;
    },
    asteroids: async () => {
      const feed = await getAsteroids(7);
      await Promise.all([saveAsteroids(feed), recordSnapshot('nasa-neows', feed)]);
      return feed.asteroids.length;
    },
    // Earth events: each source in its own step so one slow feed does not drop the others.
    // Windows (USGS week, EONET 30 days incl. closed) overlap previous runs: no gap, no duplicate.
    quakes: async () => {
      const quakes = await getQuakes('week');
      await saveWorldEvents({ quakes });
      return quakes.length;
    },
    naturalEvents: async () => {
      const natural = await getNaturalEvents('all');
      await saveWorldEvents({ natural });
      return natural.length;
    },
    disasters: async () => {
      const disasters = await getDisasters();
      await saveWorldEvents({ disasters });
      return disasters.length;
    },
    // Status pages: the latest incidents, resolved ones included, so short outages between runs are kept.
    outageIncidents: async () => {
      const history = await getIncidentHistory();
      await saveOutageIncidents(history);
      const failed = history.filter((h) => h.error);
      for (const f of failed) console.error(`[cron/ingest] outages ${f.providerId}:`, f.error);
      if (failed.length === history.length) throw new Error('every status page failed');
      return history.reduce((n, h) => n + h.incidents.length, 0);
    },
    kev: async () => {
      const catalog = await getKevCatalog();
      await saveKev(catalog);
      return catalog.length;
    },
    internetOutages: async () => {
      const events = await getInternetOutageEvents(48);
      await saveInternetOutages(events);
      return events.length;
    },
    purge: purgeOldSnapshots,
  };

  const results = await Promise.allSettled(Object.values(steps).map((step) => step()));
  const report = Object.fromEntries(
    Object.keys(steps).map((name, i) => {
      const r = results[i];
      if (r.status === 'fulfilled') return [name, { ok: true, count: r.value ?? null }];
      console.error(`[cron/ingest] ${name}:`, r.reason instanceof Error ? r.reason.message : r.reason);
      return [name, { ok: false }];
    })
  );
  const ok = results.every((r) => r.status === 'fulfilled');
  return NextResponse.json({ ok, report }, { status: ok ? 200 : 500, headers: { 'Cache-Control': 'no-store' } });
}
