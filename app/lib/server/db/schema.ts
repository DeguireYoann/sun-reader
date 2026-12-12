/**
 * Database schema (Postgres / Neon). Every statement is idempotent so it can
 * run on each cold start. To change a table later, append an `alter table ... if not exists`
 * statement rather than editing an existing one.
 */
export const SCHEMA_STATEMENTS: string[] = [
  // Raw daily payloads from the cron job, kept for backfills (purged after SNAPSHOT_RETENTION_DAYS).
  `create table if not exists api_snapshots (
    id           bigserial primary key,
    source       text not null,
    payload      jsonb not null,
    payload_hash text not null,
    fetched_at   timestamptz not null default now(),
    unique (source, payload_hash)
  )`,
  `create index if not exists api_snapshots_source_fetched_idx on api_snapshots (source, fetched_at desc)`,

  // NOAA SWPC: observed planetary Kp, 3-hour cadence.
  `create table if not exists kp_readings (
    observed_at timestamptz primary key,
    kp          real not null
  )`,

  // NOAA SWPC: solar wind (DSCOVR/ACE), ~10-minute cadence.
  `create table if not exists solar_wind_readings (
    observed_at timestamptz primary key,
    speed_kms   real,
    density     real,
    bt_nt       real,
    bz_nt       real
  )`,

  // NOAA space weather scales (G/S/R, 0-5), one row per hour seen.
  `create table if not exists noaa_scales (
    observed_at timestamptz primary key,
    g smallint not null,
    s smallint not null,
    r smallint not null
  )`,

  // NASA DONKI events.
  `create table if not exists solar_flares (
    flr_id          text primary key,
    class_type      text,
    begin_at        timestamptz,
    peak_at         timestamptz,
    end_at          timestamptz,
    source_location text,
    active_region   integer,
    raw             jsonb not null,
    updated_at      timestamptz not null default now()
  )`,
  `create index if not exists solar_flares_peak_idx on solar_flares (peak_at)`,
  `create table if not exists cmes (
    activity_id     text primary key,
    start_at        timestamptz,
    source_location text,
    speed_kms       real,
    half_angle      real,
    note            text,
    raw             jsonb not null,
    updated_at      timestamptz not null default now()
  )`,
  `create index if not exists cmes_start_idx on cmes (start_at)`,
  `create table if not exists geomagnetic_storms (
    gst_id     text primary key,
    start_at   timestamptz,
    max_kp     real,
    raw        jsonb not null,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists donki_notifications (
    message_id   text primary key,
    message_type text,
    issued_at    timestamptz,
    url          text,
    body         text
  )`,
  `create index if not exists donki_notifications_issued_idx on donki_notifications (issued_at)`,

  // NASA NeoWs close approaches. Orbit solutions get refined, so rows are updated.
  `create table if not exists neo_approaches (
    neo_id          text not null,
    approach_date   date not null,
    approach_at     timestamptz not null,
    name            text not null,
    hazardous       boolean not null,
    diameter_min_m  real,
    diameter_max_m  real,
    velocity_kms    double precision,
    miss_km         double precision,
    miss_lunar      double precision,
    jpl_url         text,
    updated_at      timestamptz not null default now(),
    primary key (neo_id, approach_date)
  )`,
  `create index if not exists neo_approaches_at_idx on neo_approaches (approach_at)`,

  // ── Earth events (/world). first_seen_at = when Sun Reader first stored the row.
  // USGS earthquakes, M2.5+. Magnitudes get revised, so rows are updated.
  `create table if not exists earthquakes (
    usgs_id       text primary key,
    magnitude     real not null,
    place         text not null,
    occurred_at   timestamptz,
    lat           double precision not null,
    lon           double precision not null,
    depth_km      real,
    tsunami       boolean not null,
    pager_alert   text,
    url           text,
    first_seen_at timestamptz not null default now(),
    updated_at    timestamptz not null default now()
  )`,
  `create index if not exists earthquakes_occurred_idx on earthquakes (occurred_at)`,
  // NASA EONET: volcanoes, wildfires, floods, storms, ice. Position/date follow the latest geometry.
  `create table if not exists natural_events (
    eonet_id      text primary key,
    title         text not null,
    category      text not null,
    event_at      timestamptz,
    lat           double precision not null,
    lon           double precision not null,
    magnitude     text,
    url           text,
    first_seen_at timestamptz not null default now(),
    updated_at    timestamptz not null default now()
  )`,
  `create index if not exists natural_events_category_at_idx on natural_events (category, event_at)`,
  // GDACS alerts. peak_alert keeps the worst level ever seen (alerts get downgraded later).
  `create table if not exists disaster_alerts (
    gdacs_id      text primary key,
    event_type    text not null,
    name          text not null,
    country       text not null,
    alert_level   text not null,
    peak_alert    text not null,
    severity      text,
    started_at    timestamptz,
    lat           double precision not null,
    lon           double precision not null,
    url           text,
    first_seen_at timestamptz not null default now(),
    updated_at    timestamptz not null default now()
  )`,
  `create index if not exists disaster_alerts_started_idx on disaster_alerts (started_at)`,

  // ── Outages and vulnerabilities (/outages).
  // Status-page incidents. level = latest, peak_level = worst seen.
  `create table if not exists outage_incidents (
    provider_id       text not null,
    incident_id       text not null,
    title             text not null,
    level             text not null,
    peak_level        text not null,
    status            text,
    started_at        timestamptz,
    source_updated_at timestamptz,
    url               text,
    detail            text,
    first_seen_at     timestamptz not null default now(),
    updated_at        timestamptz not null default now(),
    primary key (provider_id, incident_id)
  )`,
  `create index if not exists outage_incidents_started_idx on outage_incidents (started_at)`,
  // CISA Known Exploited Vulnerabilities: the full catalog, refreshed daily.
  `create table if not exists kev_vulnerabilities (
    cve_id        text primary key,
    vendor        text not null,
    product       text not null,
    name          text not null,
    description   text not null,
    date_added    date,
    due_date      date,
    ransomware    boolean not null,
    first_seen_at timestamptz not null default now(),
    updated_at    timestamptz not null default now()
  )`,
  `create index if not exists kev_vulnerabilities_added_idx on kev_vulnerabilities (date_added)`,
  // IODA country-level internet outages, one row per signal (BGP, active probing, telescope...).
  `create table if not exists internet_outages (
    country_code     text not null,
    datasource       text not null,
    started_at       timestamptz not null,
    country_name     text not null,
    score            double precision not null,
    duration_minutes integer,
    first_seen_at    timestamptz not null default now(),
    updated_at       timestamptz not null default now(),
    primary key (country_code, datasource, started_at)
  )`,
  `create index if not exists internet_outages_started_idx on internet_outages (started_at)`,
];

export const SNAPSHOT_RETENTION_DAYS = 180;
