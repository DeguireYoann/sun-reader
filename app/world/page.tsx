import type { Metadata } from 'next';
import { Activity, AlertTriangle, Flame, Newspaper } from 'lucide-react';
import { getWorldReport } from '../lib/world';
import type { AlertLevel, DisasterType, NaturalCategory } from '../lib/world/types';
import SpacePageShell, { ErrorNote, StatCard } from '../components/space/SpacePageShell';
import AutoRefresh from '../components/space/AutoRefresh';
import WorldMap, { toXY } from '../components/space/WorldMap';
import { timeAgo } from '../components/outages/level';
import { persistAfterResponse } from '../lib/server/db/background';
import { saveWorldEvents } from '../lib/server/db/persist';

export const metadata: Metadata = {
  title: 'World events · Sun Reader',
  description: 'Live earthquakes (USGS), natural events (NASA EONET), disaster alerts (GDACS) and world headlines (GDELT) on one map.',
};

export const revalidate = 300;

const ALERT_COLOR: Record<AlertLevel, string> = { Red: '#ff2d55', Orange: '#ff6a1a', Green: '#6fcf8e' };

const DISASTER_LABEL: Record<DisasterType, string> = {
  EQ: 'Earthquake',
  TC: 'Tropical cyclone',
  FL: 'Flood',
  VO: 'Volcano',
  DR: 'Drought',
  WF: 'Wildfire',
  OTHER: 'Event',
};

const NATURAL_COLOR: Record<NaturalCategory, string> = {
  Wildfires: '#e8452c',
  Volcanoes: '#ff2d55',
  'Severe Storms': '#7cc4e8',
  Floods: '#4f8fe0',
  'Sea and Lake Ice': '#cfe8f5',
  Other: '#d9b49a',
};

function Legend({ color, label, ring = false }: { color: string; label: string; ring?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={ring ? { border: `2px solid ${color}` } : { background: color }}
      />
      {label}
    </span>
  );
}

export default async function WorldPage() {
  const report = await getWorldReport();
  persistAfterResponse('world events', () => saveWorldEvents(report));
  const now = new Date(report.updatedAt).getTime();
  const quakes = report.quakes ?? [];
  const natural = report.natural ?? [];
  const disasters = report.disasters ?? [];
  const headlines = report.headlines ?? [];

  const strong = quakes.filter((q) => q.mag >= 5);
  const serious = disasters.filter((d) => d.alert !== 'Green');
  const byCategory = natural.reduce<Record<string, number>>((m, e) => ({ ...m, [e.category]: (m[e.category] ?? 0) + 1 }), {});
  const notable = natural.filter((e) => e.category !== 'Wildfires').slice(0, 8);
  const top = quakes[0];

  const title =
    serious.length > 0
      ? `${serious.length} active disaster alert${serious.length > 1 ? 's' : ''} and ${quakes.length} earthquakes in 24 h`
      : `${quakes.length} earthquakes and ${natural.length} natural events on Earth right now`;

  return (
    <SpacePageShell active="/world" title={title} subtitle="World events · USGS, NASA EONET, GDACS and GDELT">
      <AutoRefresh seconds={300} />

      {report.errors.length > 0 && (
        <ErrorNote>Some sources are temporarily unavailable: {report.errors.join(', ')}. Showing what we could load.</ErrorNote>
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Summary">
        <StatCard
          label="Earthquakes M2.5+ (24 h)"
          value={report.quakes ? quakes.length.toString() : '—'}
          hint={strong.length ? `${strong.length} at M5 or more` : 'None at M5 or more'}
        />
        <StatCard
          label="Strongest quake"
          value={top ? `M${top.mag.toFixed(1)}` : '—'}
          hint={top?.place}
          color={top && top.mag >= 6 ? 'var(--sun-orange)' : undefined}
        />
        <StatCard
          label="Disaster alerts (orange/red)"
          value={report.disasters ? serious.length.toString() : '—'}
          hint={report.disasters ? `${disasters.length} tracked by GDACS` : undefined}
          color={serious.some((d) => d.alert === 'Red') ? ALERT_COLOR.Red : serious.length ? ALERT_COLOR.Orange : undefined}
        />
        <StatCard
          label="Open natural events"
          value={report.natural ? natural.length.toString() : '—'}
          hint={byCategory.Wildfires ? `${byCategory.Wildfires} wildfires` : undefined}
        />
      </section>

      <section className="overflow-hidden rounded-[18px] border border-[var(--orbit-line)] bg-[var(--orbit-panel)]">
        <WorldMap label="World map of current earthquakes, natural events and disaster alerts">
          {natural.map((e) => {
            const { x, y } = toXY(e.lat, e.lon);
            return (
              <rect key={`n-${e.id}`} x={x - 0.6} y={y - 0.6} width={1.2} height={1.2} fill={NATURAL_COLOR[e.category]} opacity={0.75} transform={`rotate(45 ${x} ${y})`}>
                <title>{`${e.category}: ${e.title}`}</title>
              </rect>
            );
          })}
          {quakes.map((q) => {
            const { x, y } = toXY(q.lat, q.lon);
            return (
              <circle key={`q-${q.id}`} cx={x} cy={y} r={Math.max(0.5, (q.mag - 2) * 0.55)} fill="#ffb020" fillOpacity={0.35} stroke="#ffb020" strokeWidth={0.2}>
                <title>{`M${q.mag.toFixed(1)} · ${q.place}`}</title>
              </circle>
            );
          })}
          {disasters.map((d) => {
            const { x, y } = toXY(d.lat, d.lon);
            return (
              <circle key={`d-${d.id}`} cx={x} cy={y} r={d.alert === 'Green' ? 1.6 : 2.4} fill="none" stroke={ALERT_COLOR[d.alert]} strokeWidth={0.5}>
                <title>{`${d.alert} alert · ${DISASTER_LABEL[d.type]}: ${d.name}`}</title>
              </circle>
            );
          })}
        </WorldMap>
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-3 text-xs text-[var(--text-soft)]">
          <Legend color="#ffb020" label="Earthquake (size = magnitude)" />
          <Legend color={ALERT_COLOR.Red} label="GDACS red alert" ring />
          <Legend color={ALERT_COLOR.Orange} label="Orange alert" ring />
          <Legend color={ALERT_COLOR.Green} label="Green alert" ring />
          {(['Wildfires', 'Volcanoes', 'Severe Storms', 'Floods'] as const).map((c) => (
            <Legend key={c} color={NATURAL_COLOR[c]} label={c} />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="glass-card p-4 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle size={18} aria-hidden="true" className="text-[var(--sun-orange)]" />
            <h2 className="text-xl font-semibold">Disaster alerts</h2>
          </div>
          {!report.disasters ? (
            <p className="text-sm text-[var(--text-soft)]">GDACS unavailable right now.</p>
          ) : disasters.length === 0 ? (
            <p className="text-sm text-[var(--text-soft)]">No active GDACS events.</p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {disasters.slice(0, 10).map((d) => (
                <li key={d.id} className="flex items-start gap-3 py-2.5 text-sm">
                  <span aria-hidden="true" className="mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ALERT_COLOR[d.alert] }} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {d.url ? (
                        <a href={d.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{d.name}</a>
                      ) : (
                        d.name
                      )}
                    </p>
                    <p className="text-[13px] text-[var(--text-soft)]">
                      <span className="sr-only">{d.alert} alert · </span>
                      {DISASTER_LABEL[d.type]}{d.country && ` · ${d.country}`}{d.severity && ` · ${d.severity}`}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-[var(--text-muted)]">{timeAgo(d.from, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass-card p-4 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity size={18} aria-hidden="true" className="text-[var(--sun-yellow)]" />
            <h2 className="text-xl font-semibold">Strongest earthquakes · 24 h</h2>
          </div>
          {!report.quakes ? (
            <p className="text-sm text-[var(--text-soft)]">USGS unavailable right now.</p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {quakes.slice(0, 10).map((q) => (
                <li key={q.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span
                    className="font-display w-12 shrink-0 text-lg font-extrabold tabular-nums"
                    style={{ color: q.mag >= 6 ? 'var(--sun-orange)' : q.mag >= 5 ? 'var(--sun-yellow)' : 'var(--foreground)' }}
                  >
                    {q.mag.toFixed(1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <a href={q.url} target="_blank" rel="noopener noreferrer" className="block truncate font-medium hover:underline">{q.place}</a>
                    <p className="text-[13px] text-[var(--text-soft)]">
                      {q.depthKm !== null && `${Math.round(q.depthKm)} km deep`}
                      {q.tsunami && ' · tsunami flag'}
                      {q.alert && ` · PAGER ${q.alert}`}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-[var(--text-muted)]">{timeAgo(q.time, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass-card p-4 sm:p-6">
          <div className="mb-1 flex items-center gap-2">
            <Flame size={18} aria-hidden="true" className="text-[var(--sun-red)]" />
            <h2 className="text-xl font-semibold">Natural events</h2>
          </div>
          <p className="mb-4 text-xs text-[var(--text-muted)]">Open events tracked by NASA EONET, last 30 days</p>
          {!report.natural ? (
            <p className="text-sm text-[var(--text-soft)]">NASA EONET unavailable right now.</p>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap gap-2">
                {Object.entries(byCategory)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cat, n]) => (
                    <span key={cat} className="rounded-full bg-[var(--card)] px-3 py-1 text-[13px]">
                      <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: NATURAL_COLOR[cat as NaturalCategory] }} />
                      {cat} <strong className="tabular-nums">{n}</strong>
                    </span>
                  ))}
              </div>
              <ul className="space-y-2 text-sm">
                {notable.map((e) => (
                  <li key={e.id} className="flex items-baseline justify-between gap-3">
                    {e.url ? (
                      <a href={e.url} target="_blank" rel="noopener noreferrer" className="truncate hover:underline">{e.title}</a>
                    ) : (
                      <span className="truncate">{e.title}</span>
                    )}
                    <span className="shrink-0 text-xs text-[var(--text-muted)]">{e.magnitude ?? timeAgo(e.date, now)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="glass-card p-4 sm:p-6">
          <div className="mb-1 flex items-center gap-2">
            <Newspaper size={18} aria-hidden="true" className="text-[var(--orbit)]" />
            <h2 className="text-xl font-semibold">Headlines</h2>
          </div>
          <p className="mb-4 text-xs text-[var(--text-muted)]">Disasters, outages and incidents in world news · GDELT, last 24 h</p>
          {!report.headlines ? (
            <p className="text-sm text-[var(--text-soft)]">GDELT unavailable right now.</p>
          ) : headlines.length === 0 ? (
            <p className="text-sm text-[var(--text-soft)]">No matching headlines.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {headlines.slice(0, 10).map((h) => (
                <li key={h.url}>
                  <a href={h.url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium hover:underline">{h.title}</a>
                  <p className="text-xs text-[var(--text-muted)]">
                    {h.domain}{h.country && ` · ${h.country}`}{h.seenAt && ` · ${timeAgo(h.seenAt, now)}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Sources: USGS Earthquake Hazards Program, NASA EONET, GDACS (UN / European Commission), GDELT Project. Headlines are third-party links, unverified. Refreshes every 5 min.
      </p>
    </SpacePageShell>
  );
}
