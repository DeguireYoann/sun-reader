import 'server-only';

import { createHash } from 'node:crypto';
import type { NASANotification, SolarData } from '../../../types/nasa';
import type { AsteroidFeed } from '../../space/neo';
import type { SpaceWeather } from '../../space/space-weather';
import type { Disaster, NaturalEvent, Quake } from '../../world/types';
import type { Incident, KevEntry, OutagesReport } from '../../outages/types';
import type { IodaEventRow } from '../../outages/cyber';
import { getDb } from './client';
import { SNAPSHOT_RETENTION_DAYS } from './schema';

/**
 * Bulk upsert: rows travel as one JSON parameter and are expanded server-side with
 * jsonb_to_recordset, so each table costs a single HTTP round trip whatever the row count.
 */
async function upsert(
  rows: Record<string, unknown>[],
  table: string,
  columns: Record<string, string>,
  conflict: string
) {
  if (!rows.length) return;
  const sql = await getDb();
  const names = Object.keys(columns);
  const recordDef = names.map((n) => `${n} ${columns[n]}`).join(', ');
  // Big lists (the ~1,500-row KEV catalog) go in chunks to keep each request small.
  for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
    await sql.query(
      `insert into ${table} (${names.join(', ')})
       select ${names.join(', ')} from jsonb_to_recordset($1::jsonb) as x(${recordDef})
       ${conflict}`,
      [JSON.stringify(rows.slice(i, i + UPSERT_CHUNK))]
    );
  }
}

const UPSERT_CHUNK = 500;

/**
 * `on conflict ... do update` that only writes when a tracked column changed,
 * so a daily re-read of the same events costs no row writes.
 */
function updateIfChanged(table: string, key: string, cols: string[], extra = '') {
  const t = (c: string) => `${table}.${c}`;
  return `on conflict (${key}) do update set ${cols.map((c) => `${c} = excluded.${c}`).join(', ')}${extra}, updated_at = now()
    where (${cols.map(t).join(', ')}) is distinct from (${cols.map((c) => `excluded.${c}`).join(', ')})`;
}

/** Deduplicates by key (a batch with the same key twice makes Postgres refuse the upsert). */
function uniqueBy<T>(rows: T[], key: (r: T) => string): T[] {
  return [...new Map(rows.map((r) => [key(r), r])).values()];
}

const dateOnly = (v: string | undefined | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

const iso = (v: string | undefined | null) => {
  if (!v) return null;
  // DONKI times look like "2026-12-01T04:12Z" (UTC).
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

/** Keeps the full payload of a cron run; identical payloads are stored once. */
export async function recordSnapshot(source: string, payload: unknown) {
  const sql = await getDb();
  const json = JSON.stringify(payload);
  const hash = createHash('sha256').update(json).digest('hex');
  await sql.query(
    `insert into api_snapshots (source, payload, payload_hash) values ($1, $2::jsonb, $3)
     on conflict (source, payload_hash) do nothing`,
    [source, json, hash]
  );
}

export async function purgeOldSnapshots() {
  const sql = await getDb();
  await sql.query(`delete from api_snapshots where fetched_at < now() - make_interval(days => $1)`, [
    SNAPSHOT_RETENTION_DAYS,
  ]);
}

export async function saveSolarData(data: Pick<SolarData, 'cme' | 'flares' | 'storms'>) {
  await Promise.all([
    upsert(
      data.flares.filter((f) => f.flrID).map((f) => ({
        flr_id: f.flrID,
        class_type: f.classType ?? null,
        begin_at: iso(f.beginTime),
        peak_at: iso(f.peakTime),
        end_at: iso(f.endTime),
        source_location: f.sourceLocation ?? null,
        active_region: f.activeRegionNum ?? null,
        raw: f,
      })),
      'solar_flares',
      {
        flr_id: 'text', class_type: 'text', begin_at: 'timestamptz', peak_at: 'timestamptz',
        end_at: 'timestamptz', source_location: 'text', active_region: 'integer', raw: 'jsonb',
      },
      `on conflict (flr_id) do update set class_type = excluded.class_type, begin_at = excluded.begin_at,
         peak_at = excluded.peak_at, end_at = excluded.end_at, source_location = excluded.source_location,
         active_region = excluded.active_region, raw = excluded.raw, updated_at = now()
       where solar_flares.raw is distinct from excluded.raw`
    ),
    upsert(
      data.cme.filter((c) => c.activityID).map((c) => {
        const speeds = (c.cmeAnalyses ?? []).map((a) => a.speed).filter((s) => Number.isFinite(s));
        const best = c.cmeAnalyses?.find((a) => Number.isFinite(a.halfAngle));
        return {
          activity_id: c.activityID,
          start_at: iso(c.startTime),
          source_location: c.sourceLocation || null,
          speed_kms: speeds.length ? Math.max(...speeds) : null,
          half_angle: best?.halfAngle ?? null,
          note: c.note ?? null,
          raw: c,
        };
      }),
      'cmes',
      {
        activity_id: 'text', start_at: 'timestamptz', source_location: 'text', speed_kms: 'real',
        half_angle: 'real', note: 'text', raw: 'jsonb',
      },
      `on conflict (activity_id) do update set start_at = excluded.start_at,
         source_location = excluded.source_location, speed_kms = excluded.speed_kms,
         half_angle = excluded.half_angle, note = excluded.note, raw = excluded.raw, updated_at = now()
       where cmes.raw is distinct from excluded.raw`
    ),
    upsert(
      data.storms.filter((g) => g.gstID).map((g) => {
        const kps = (g.allKpIndex ?? []).map((k) => k.kpIndex).filter((k) => Number.isFinite(k));
        return {
          gst_id: g.gstID,
          start_at: iso(g.startTime),
          max_kp: kps.length ? Math.max(...kps) : null,
          raw: g,
        };
      }),
      'geomagnetic_storms',
      { gst_id: 'text', start_at: 'timestamptz', max_kp: 'real', raw: 'jsonb' },
      `on conflict (gst_id) do update set start_at = excluded.start_at, max_kp = excluded.max_kp,
         raw = excluded.raw, updated_at = now()
       where geomagnetic_storms.raw is distinct from excluded.raw`
    ),
  ]);
}

export async function saveNotifications(list: NASANotification[]) {
  await upsert(
    list.filter((n) => n.messageID).map((n) => ({
      message_id: n.messageID,
      message_type: n.messageType ?? null,
      issued_at: iso(n.messageIssueTime),
      url: n.messageURL ?? null,
      body: n.messageBody ?? null,
    })),
    'donki_notifications',
    { message_id: 'text', message_type: 'text', issued_at: 'timestamptz', url: 'text', body: 'text' },
    'on conflict (message_id) do nothing'
  );
}

export async function saveSpaceWeather(sw: SpaceWeather) {
  // Merge the speed and Bz series (same timestamps when both instruments report).
  const wind = new Map<string, Record<string, unknown>>();
  const at = (time: string) => {
    let row = wind.get(time);
    if (!row) wind.set(time, (row = { observed_at: time, speed_kms: null, density: null, bt_nt: null, bz_nt: null }));
    return row;
  };
  for (const p of sw.solarWind?.speedSeries ?? []) at(p.time).speed_kms = p.value;
  for (const p of sw.solarWind?.bzSeries ?? []) at(p.time).bz_nt = p.value;
  if (sw.solarWind) {
    const last = at(sw.solarWind.time);
    last.speed_kms ??= sw.solarWind.speed;
    last.density = sw.solarWind.density;
    last.bt_nt = sw.solarWind.bt;
    last.bz_nt ??= sw.solarWind.bz;
  }

  const hour = new Date();
  hour.setUTCMinutes(0, 0, 0);

  await Promise.all([
    upsert(
      sw.kpHistory.filter((k) => k.kind === 'observed').map((k) => ({ observed_at: k.time, kp: k.kp })),
      'kp_readings',
      { observed_at: 'timestamptz', kp: 'real' },
      'on conflict (observed_at) do update set kp = excluded.kp where kp_readings.kp <> excluded.kp'
    ),
    upsert(
      [...wind.values()],
      'solar_wind_readings',
      { observed_at: 'timestamptz', speed_kms: 'real', density: 'real', bt_nt: 'real', bz_nt: 'real' },
      `on conflict (observed_at) do update set
         speed_kms = coalesce(excluded.speed_kms, solar_wind_readings.speed_kms),
         density   = coalesce(excluded.density,   solar_wind_readings.density),
         bt_nt     = coalesce(excluded.bt_nt,     solar_wind_readings.bt_nt),
         bz_nt     = coalesce(excluded.bz_nt,     solar_wind_readings.bz_nt)`
    ),
    upsert(
      sw.scales
        ? [{ observed_at: hour.toISOString(), g: sw.scales.G.scale, s: sw.scales.S.scale, r: sw.scales.R.scale }]
        : [],
      'noaa_scales',
      { observed_at: 'timestamptz', g: 'smallint', s: 'smallint', r: 'smallint' },
      'on conflict (observed_at) do update set g = excluded.g, s = excluded.s, r = excluded.r'
    ),
  ]);
}

export async function saveAsteroids(feed: AsteroidFeed) {
  await upsert(
    feed.asteroids.map((a) => ({
      neo_id: a.id,
      approach_date: a.approachIso.slice(0, 10),
      approach_at: a.approachIso,
      name: a.name,
      hazardous: a.hazardous,
      diameter_min_m: a.diameterMinM,
      diameter_max_m: a.diameterMaxM,
      velocity_kms: a.velocityKms,
      miss_km: a.missKm,
      miss_lunar: a.missLunar,
      jpl_url: a.jplUrl,
    })),
    'neo_approaches',
    {
      neo_id: 'text', approach_date: 'date', approach_at: 'timestamptz', name: 'text', hazardous: 'boolean',
      diameter_min_m: 'real', diameter_max_m: 'real', velocity_kms: 'double precision',
      miss_km: 'double precision', miss_lunar: 'double precision', jpl_url: 'text',
    },
    `on conflict (neo_id, approach_date) do update set approach_at = excluded.approach_at,
       name = excluded.name, hazardous = excluded.hazardous, diameter_min_m = excluded.diameter_min_m,
       diameter_max_m = excluded.diameter_max_m, velocity_kms = excluded.velocity_kms,
       miss_km = excluded.miss_km, miss_lunar = excluded.miss_lunar, jpl_url = excluded.jpl_url,
       updated_at = now()
     where (neo_approaches.approach_at, neo_approaches.name, neo_approaches.hazardous,
            neo_approaches.diameter_min_m, neo_approaches.diameter_max_m, neo_approaches.velocity_kms,
            neo_approaches.miss_km, neo_approaches.miss_lunar, neo_approaches.jpl_url)
       is distinct from
           (excluded.approach_at, excluded.name, excluded.hazardous,
            excluded.diameter_min_m, excluded.diameter_max_m, excluded.velocity_kms,
            excluded.miss_km, excluded.miss_lunar, excluded.jpl_url)`
  );
}

/* ---------- Earth events (/world) ---------- */

export async function saveWorldEvents(r: { quakes?: Quake[] | null; natural?: NaturalEvent[] | null; disasters?: Disaster[] | null }) {
  const quakeCols = ['magnitude', 'place', 'occurred_at', 'lat', 'lon', 'depth_km', 'tsunami', 'pager_alert', 'url'];
  const naturalCols = ['title', 'category', 'event_at', 'lat', 'lon', 'magnitude', 'url'];
  const disasterCols = ['event_type', 'name', 'country', 'alert_level', 'severity', 'started_at', 'lat', 'lon', 'url'];
  await Promise.all([
    upsert(
      uniqueBy(r.quakes ?? [], (q) => q.id).map((q) => ({
        usgs_id: q.id,
        magnitude: q.mag,
        place: q.place,
        occurred_at: iso(q.time),
        lat: q.lat,
        lon: q.lon,
        depth_km: q.depthKm,
        tsunami: q.tsunami,
        pager_alert: q.alert,
        url: q.url,
      })),
      'earthquakes',
      {
        usgs_id: 'text', magnitude: 'real', place: 'text', occurred_at: 'timestamptz', lat: 'double precision',
        lon: 'double precision', depth_km: 'real', tsunami: 'boolean', pager_alert: 'text', url: 'text',
      },
      updateIfChanged('earthquakes', 'usgs_id', quakeCols)
    ),
    upsert(
      uniqueBy(r.natural ?? [], (e) => e.id).map((e) => ({
        eonet_id: e.id,
        title: e.title,
        category: e.category,
        event_at: iso(e.date),
        lat: e.lat,
        lon: e.lon,
        magnitude: e.magnitude,
        url: e.url,
      })),
      'natural_events',
      {
        eonet_id: 'text', title: 'text', category: 'text', event_at: 'timestamptz', lat: 'double precision',
        lon: 'double precision', magnitude: 'text', url: 'text',
      },
      updateIfChanged('natural_events', 'eonet_id', naturalCols)
    ),
    upsert(
      uniqueBy(r.disasters ?? [], (d) => d.id).map((d) => ({
        gdacs_id: d.id,
        event_type: d.type,
        name: d.name,
        country: d.country,
        alert_level: d.alert,
        peak_alert: d.alert,
        severity: d.severity || null,
        started_at: iso(d.from),
        lat: d.lat,
        lon: d.lon,
        url: d.url,
      })),
      'disaster_alerts',
      {
        gdacs_id: 'text', event_type: 'text', name: 'text', country: 'text', alert_level: 'text', peak_alert: 'text',
        severity: 'text', started_at: 'timestamptz', lat: 'double precision', lon: 'double precision', url: 'text',
      },
      updateIfChanged(
        'disaster_alerts',
        'gdacs_id',
        disasterCols,
        `, peak_alert = case when array_position(array['Green','Orange','Red'], excluded.alert_level)
             > array_position(array['Green','Orange','Red'], disaster_alerts.peak_alert)
           then excluded.alert_level else disaster_alerts.peak_alert end`
      )
    ),
  ]);
}

/* ---------- Outages and vulnerabilities (/outages) ---------- */

const LEVELS = `array['unknown','operational','maintenance','minor','major','critical']`;

export async function saveOutageIncidents(list: { providerId: string; incidents: Incident[] }[]) {
  const rows = list.flatMap(({ providerId, incidents }) =>
    incidents.map((i) => ({
      provider_id: providerId,
      incident_id: i.id,
      title: i.title,
      level: i.level,
      peak_level: i.level,
      status: i.status || null,
      started_at: iso(i.startedAt),
      source_updated_at: iso(i.updatedAt),
      url: i.url,
      detail: i.detail ?? null,
    }))
  );
  await upsert(
    uniqueBy(rows, (r) => `${r.provider_id}|${r.incident_id}`),
    'outage_incidents',
    {
      provider_id: 'text', incident_id: 'text', title: 'text', level: 'text', peak_level: 'text', status: 'text',
      started_at: 'timestamptz', source_updated_at: 'timestamptz', url: 'text', detail: 'text',
    },
    updateIfChanged(
      'outage_incidents',
      'provider_id, incident_id',
      ['title', 'level', 'status', 'started_at', 'source_updated_at', 'url', 'detail'],
      `, peak_level = case when array_position(${LEVELS}, excluded.level) > array_position(${LEVELS}, outage_incidents.peak_level)
           then excluded.level else outage_incidents.peak_level end`
    )
  );
}

export async function saveKev(entries: KevEntry[]) {
  const cols = ['vendor', 'product', 'name', 'description', 'date_added', 'due_date', 'ransomware'];
  await upsert(
    uniqueBy(entries, (e) => e.cveId).map((e) => ({
      cve_id: e.cveId,
      vendor: e.vendor,
      product: e.product,
      name: e.name,
      description: e.description,
      date_added: dateOnly(e.dateAdded),
      due_date: dateOnly(e.dueDate),
      ransomware: e.ransomware,
    })),
    'kev_vulnerabilities',
    {
      cve_id: 'text', vendor: 'text', product: 'text', name: 'text', description: 'text',
      date_added: 'date', due_date: 'date', ransomware: 'boolean',
    },
    updateIfChanged('kev_vulnerabilities', 'cve_id', cols)
  );
}

export async function saveInternetOutages(events: IodaEventRow[]) {
  await upsert(
    uniqueBy(events, (e) => `${e.countryCode}|${e.datasource}|${e.startedAt}`).map((e) => ({
      country_code: e.countryCode,
      datasource: e.datasource,
      started_at: e.startedAt,
      country_name: e.countryName,
      score: e.score,
      duration_minutes: e.durationMinutes,
    })),
    'internet_outages',
    {
      country_code: 'text', datasource: 'text', started_at: 'timestamptz', country_name: 'text',
      score: 'double precision', duration_minutes: 'integer',
    },
    updateIfChanged('internet_outages', 'country_code, datasource, started_at', ['country_name', 'score', 'duration_minutes'])
  );
}

/** What a visit to /outages saves: the open status-page incidents (the daily cron adds resolved ones, KEV and IODA). */
export async function saveOutagesReport(report: OutagesReport) {
  await saveOutageIncidents(report.providers.filter((p) => !p.error).map((p) => ({ providerId: p.id, incidents: p.incidents })));
}
