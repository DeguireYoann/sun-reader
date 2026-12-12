'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import TopNav from '../TopNav';
import { buildSatellites, type TrackedSatellite } from '../../lib/orbit';
import type { SatellitesResponse } from '../../lib/satellite-groups';
import type { WorldReport, NaturalCategory, AlertLevel } from '../../lib/world/types';
import type { OutagesReport } from '../../lib/outages/types';
import { LEVEL_RANK } from '../../lib/outages/types';
import { LEVEL_STYLE } from '../outages/level';
import type { LayerId, Marker } from './types';

const OpsGlobe = dynamic(() => import('./OpsGlobe'), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center gap-2 text-[var(--text-soft)]">
      <Loader2 className="animate-spin" size={18} /> Loading globe…
    </div>
  ),
});

const REFRESH_MS = 5 * 60_000;
const ISS_NORAD_ID = 25544;

const ALERT_COLOR: Record<AlertLevel, string> = { Red: '#ff2d55', Orange: '#ff6a1a', Green: '#6fcf8e' };
const NATURAL_COLOR: Record<NaturalCategory, string> = {
  Wildfires: '#e8452c',
  Volcanoes: '#ff2d55',
  'Severe Storms': '#7cc4e8',
  Floods: '#4f8fe0',
  'Sea and Lake Ice': '#cfe8f5',
  Other: '#d9b49a',
};

const LAYERS: { id: LayerId; label: string; color: string }[] = [
  { id: 'satellites', label: 'Satellites', color: '#7cc4e8' },
  { id: 'quakes', label: 'Earthquakes', color: '#ffb020' },
  { id: 'disasters', label: 'Disaster alerts', color: '#ff6a1a' },
  { id: 'natural', label: 'Natural events', color: '#e8452c' },
];

function utc(iso: string | null) {
  if (!iso) return '';
  return (
    new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' }) +
    ' UTC'
  );
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.json() as Promise<T>;
}

function buildMarkers(world: WorldReport | null): Marker[] {
  if (!world) return [];
  const out: Marker[] = [];
  for (const e of world.natural ?? []) {
    out.push({ id: `n-${e.id}`, layer: 'natural', lat: e.lat, lon: e.lon, color: NATURAL_COLOR[e.category], weight: 1, label: e.title, sub: `${e.category} · ${utc(e.date)}`, url: e.url });
  }
  for (const q of world.quakes ?? []) {
    out.push({
      id: `q-${q.id}`,
      layer: 'quakes',
      lat: q.lat,
      lon: q.lon,
      color: '#ffb020',
      weight: q.mag >= 5.5 ? 3 : q.mag >= 4 ? 2 : 1,
      pulse: q.mag >= 6,
      label: `M${q.mag.toFixed(1)} · ${q.place}`,
      sub: `Earthquake · ${utc(q.time)}${q.depthKm !== null ? ` · ${Math.round(q.depthKm)} km deep` : ''}`,
      url: q.url,
    });
  }
  for (const d of world.disasters ?? []) {
    out.push({
      id: `d-${d.id}`,
      layer: 'disasters',
      lat: d.lat,
      lon: d.lon,
      color: ALERT_COLOR[d.alert],
      weight: d.alert === 'Red' ? 3 : d.alert === 'Orange' ? 2 : 1,
      pulse: d.alert === 'Red',
      label: d.name,
      sub: `${d.alert} alert${d.country ? ` · ${d.country}` : ''}${d.severity ? ` · ${d.severity}` : ''}`,
      url: d.url,
    });
  }
  return out;
}

function Panel({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[14px] bg-[var(--card)] p-3.5">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">{title}</h2>
        {href && (
          <Link href={href} className="text-xs text-[var(--text-soft)] hover:text-[var(--foreground)]">
            Details →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default function OpsConsole() {
  const [world, setWorld] = useState<WorldReport | null>(null);
  const [outages, setOutages] = useState<OutagesReport | null>(null);
  const [satellites, setSatellites] = useState<TrackedSatellite[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [layers, setLayers] = useState<Record<LayerId, boolean>>({ satellites: true, quakes: true, disasters: true, natural: true });
  const [selected, setSelected] = useState<Marker | null>(null);

  const load = useCallback(() => {
    const errs: string[] = [];
    Promise.all([
      getJson<WorldReport>('/api/world').then(setWorld, () => errs.push('world events')),
      getJson<OutagesReport>('/api/outages').then(setOutages, () => errs.push('outages')),
    ]).then(() => setFailed(errs));
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled(
      ['stations', 'visual'].map((g) =>
        fetch(`/api/satellites?group=${g}`, { signal: controller.signal }).then((r) => (r.ok ? (r.json() as Promise<SatellitesResponse>) : null))
      )
    ).then((results) => {
      if (controller.signal.aborted) return;
      const seen = new Set<number>();
      const omms = results.flatMap((r) => (r.status === 'fulfilled' && r.value ? r.value.satellites : [])).filter((o) => !seen.has(o.NORAD_CAT_ID) && seen.add(o.NORAD_CAT_ID));
      setSatellites(buildSatellites(omms));
    });
    return () => controller.abort();
  }, []);

  const allMarkers = useMemo(() => buildMarkers(world), [world]);
  const markers = useMemo(() => allMarkers.filter((m) => layers[m.layer]), [allMarkers, layers]);
  const issIndex = useMemo(() => {
    const i = satellites.findIndex((s) => s.omm.NORAD_CAT_ID === ISS_NORAD_ID);
    return i >= 0 ? i : null;
  }, [satellites]);

  const focus = (id: string) => {
    const m = allMarkers.find((x) => x.id === id);
    if (!m) return;
    setLayers((l) => ({ ...l, [m.layer]: true }));
    setSelected(m);
  };

  const degraded = (outages?.providers ?? []).filter((p) => LEVEL_RANK[p.level] >= LEVEL_RANK.minor);
  const alerts = (world?.disasters ?? []).filter((d) => d.alert !== 'Green').slice(0, 5);
  const quakes = (world?.quakes ?? []).slice(0, 5);
  const counts: Record<LayerId, number> = {
    satellites: satellites.length,
    quakes: world?.quakes?.length ?? 0,
    disasters: world?.disasters?.length ?? 0,
    natural: world?.natural?.length ?? 0,
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] lg:h-screen">
      <TopNav />
      <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-5 pb-3 sm:px-6">
        <div>
          <p className="text-[15px] font-semibold text-[var(--orbit)]">Ops globe · everything on one Earth</p>
          <h1 className="mt-1 text-[clamp(26px,3.6vw,38px)] font-extrabold leading-[1.05]">
            {world
              ? `${alerts.length} alert${alerts.length === 1 ? '' : 's'}, ${counts.quakes} quakes, ${degraded.length} service${degraded.length === 1 ? '' : 's'} down`
              : 'Ops globe'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Map layers">
          {LAYERS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={layers[l.id]}
              onClick={() => setLayers((s) => ({ ...s, [l.id]: !s[l.id] }))}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-sm transition-colors ${
                layers[l.id] ? 'border-[var(--orbit)] text-[var(--foreground)]' : 'border-[var(--line)] text-[var(--text-muted)]'
              }`}
            >
              <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: layers[l.id] ? l.color : 'transparent', border: `1px solid ${l.color}` }} />
              {l.label}
              <span className="tabular-nums text-[var(--text-muted)]">{counts[l.id] || ''}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative min-h-[60vh] flex-1 border-y border-[var(--orbit-line)] lg:min-h-0">
          <OpsGlobe
            markers={markers}
            satellites={layers.satellites ? satellites : []}
            issIndex={layers.satellites ? issIndex : null}
            selected={selected}
            onSelect={setSelected}
          />
          {selected?.url && (
            <a
              href={selected.url}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3 left-3 rounded-full bg-[var(--card)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[#341509]"
            >
              Open source for “{selected.label.slice(0, 40)}” ↗
            </a>
          )}
        </div>

        <aside className="w-full space-y-3 overflow-y-auto p-4 lg:w-[360px] lg:border-l lg:border-[var(--line)]" aria-label="Situation briefing">
          {failed.length > 0 && <p className="text-xs text-[#ff8a5c]">Could not load: {failed.join(', ')}.</p>}

          <Panel title="Services" href="/outages">
            {!outages ? (
              <p className="text-sm text-[var(--text-soft)]">Loading…</p>
            ) : degraded.length === 0 ? (
              <p className="text-sm">
                <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full bg-[#6fcf8e]" />
                All {outages.providers.length} tracked services are up
              </p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {degraded.map((p) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: LEVEL_STYLE[p.level].color }} />
                    <strong className="font-semibold">{p.name}</strong>
                    <span className="truncate text-[var(--text-soft)]">{p.description}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Disaster alerts" href="/world">
            {alerts.length === 0 ? (
              <p className="text-sm text-[var(--text-soft)]">{world ? 'No orange or red alert right now.' : 'Loading…'}</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {alerts.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => focus(`d-${d.id}`)} className="flex w-full items-center gap-2 rounded-md py-1 text-left hover:text-[var(--sun-yellow)]">
                      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: ALERT_COLOR[d.alert] }} />
                      <span className="truncate">{d.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Strongest quakes · 24 h" href="/world">
            {quakes.length === 0 ? (
              <p className="text-sm text-[var(--text-soft)]">{world ? 'No data.' : 'Loading…'}</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {quakes.map((q) => (
                  <li key={q.id}>
                    <button type="button" onClick={() => focus(`q-${q.id}`)} className="flex w-full items-baseline gap-2 rounded-md py-1 text-left hover:text-[var(--sun-yellow)]">
                      <span className="font-display w-9 shrink-0 font-extrabold tabular-nums" style={{ color: q.mag >= 6 ? 'var(--sun-orange)' : 'var(--sun-yellow)' }}>
                        {q.mag.toFixed(1)}
                      </span>
                      <span className="truncate">{q.place}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Internet drops · 24 h" href="/outages">
            {!outages?.internet?.length ? (
              <p className="text-sm text-[var(--text-soft)]">{outages ? 'No country-level outage detected.' : 'Loading…'}</p>
            ) : (
              <p className="text-sm">{outages.internet.slice(0, 6).map((o) => o.countryName).join(', ')}</p>
            )}
          </Panel>

          <Panel title="Exploited CVEs" href="/outages">
            {!outages?.kev ? (
              <p className="text-sm text-[var(--text-soft)]">{outages ? 'Unavailable.' : 'Loading…'}</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {outages.kev.latest.slice(0, 3).map((v) => (
                  <li key={v.cveId} className="truncate">
                    <span className="font-mono text-[var(--sun-yellow)]">{v.cveId}</span> {v.vendor} {v.product}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Headlines" href="/world">
            {!world?.headlines?.length ? (
              <p className="text-sm text-[var(--text-soft)]">{world ? 'No headlines.' : 'Loading…'}</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {world.headlines.slice(0, 4).map((h) => (
                  <li key={h.url}>
                    <a href={h.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{h.title}</a>
                    <span className="block text-xs text-[var(--text-muted)]">{h.domain}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
