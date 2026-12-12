import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { getAsteroids, type AsteroidFeed } from '../lib/space/neo';
import { persistAfterResponse } from '../lib/server/db/background';
import { saveAsteroids } from '../lib/server/db/persist';
import { parseIntParam } from '../lib/space/http';
import SpacePageShell, { ErrorNote, StatCard } from '../components/space/SpacePageShell';

export const metadata: Metadata = {
  title: 'Near-Earth Asteroids · Sun Reader',
  description: 'Asteroids making close approaches to Earth this week, from NASA NeoWs.',
};

export const revalidate = 3600;

const RANGES = [1, 3, 7] as const;
const nf = new Intl.NumberFormat('en-US');

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    hour12: false,
  });
}

function size(min: number, max: number) {
  const avg = (min + max) / 2;
  return avg >= 1000 ? `${(avg / 1000).toFixed(1)} km` : `${Math.round(avg)} m`;
}

export default async function AsteroidsPage({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  const raw = (await searchParams).days;
  const days = parseIntParam(typeof raw === 'string' ? raw : undefined, { min: 1, max: 7, fallback: 7 }) ?? 7;

  let feed: AsteroidFeed | null = null;
  try {
    feed = await getAsteroids(days);
    const saved = feed;
    persistAfterResponse('asteroids page', () => saveAsteroids(saved));
  } catch (error) {
    console.error('[asteroids page]', error);
  }

  const list = feed?.asteroids ?? [];
  const hazardous = list.filter((a) => a.hazardous).length;
  const closest = [...list].sort((a, b) => a.missKm - b.missKm).slice(0, 10);
  const biggest = list.reduce<(typeof list)[number] | null>((m, a) => (!m || a.diameterMaxM > m.diameterMaxM ? a : m), null);
  const maxLd = Math.max(1, ...closest.map((a) => a.missLunar));

  return (
    <SpacePageShell
      active="/asteroids"
      title={
        !feed
          ? 'Near-Earth asteroids'
          : `${list.length} asteroid${list.length === 1 ? '' : 's'} fly by Earth ${days === 1 ? 'today' : `in the next ${days} days`}${
              closest[0] && closest[0].missLunar < 1 ? ', one closer than the Moon' : ''
            }`
      }
      subtitle="Near-Earth asteroids · NASA NeoWs"
    >
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Time range">
        {RANGES.map((d) => (
          <Link
            key={d}
            href={`/asteroids?days=${d}`}
            aria-current={d === days ? 'true' : undefined}
            className={`inline-flex min-h-[44px] items-center px-5 rounded-full text-sm transition-colors ${
              d === days ? 'bg-[var(--sun-orange)] text-[#1a0703] font-semibold' : 'border border-[var(--line)] text-[var(--foreground)] hover:border-[var(--sun-orange)]'
            }`}
          >
            {d === 1 ? 'Today' : `Next ${d} days`}
          </Link>
        ))}
        {feed && <span className="text-xs text-gray-500 ml-2">{feed.startDate} → {feed.endDate}</span>}
      </div>

      {!feed ? (
        <ErrorNote>NASA NeoWs is unavailable right now (possibly rate-limited). Please try again in a few minutes.</ErrorNote>
      ) : (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Close approaches" value={list.length.toString()} />
            <StatCard
              label="Potentially hazardous"
              value={hazardous.toString()}
              hint="PHA: ≥ ~140 m and orbit within 0.05 AU"
              color={hazardous ? 'var(--sun-orange)' : undefined}
            />
            <StatCard
              label="Closest pass"
              value={closest[0] ? closest[0].missLunar.toFixed(2) : '—'}
              unit="LD"
              hint={closest[0] ? `${closest[0].name} · ${nf.format(Math.round(closest[0].missKm))} km` : undefined}
            />
            <StatCard
              label="Largest"
              value={biggest ? size(biggest.diameterMinM, biggest.diameterMaxM) : '—'}
              hint={biggest?.name}
            />
          </section>

          {closest.length > 0 && (
            <section className="glass-card p-4 sm:p-6">
              <h2 className="text-xl font-semibold">Closest approaches</h2>
              <p className="text-xs text-gray-400 mb-4">Miss distance in lunar distances (1 LD ≈ 384,400 km, the Earth–Moon distance)</p>
              <ul className="space-y-2">
                {closest.map((a) => (
                  <li key={a.id} className="grid grid-cols-[minmax(0,9rem)_1fr_4rem] sm:grid-cols-[12rem_1fr_5rem] items-center gap-3 text-sm">
                    <span className="truncate flex items-center gap-1" title={a.name}>
                      {a.hazardous && <AlertTriangle size={14} className="shrink-0 text-[var(--sun-orange)]" aria-label="Potentially hazardous" />}
                      {a.name}
                    </span>
                    <span className="relative h-3 rounded-full bg-white/5">
                      {maxLd >= 1 && (
                        <span className="absolute top-[-3px] bottom-[-3px] w-px bg-white/40" style={{ left: `${(1 / maxLd) * 100}%` }} title="Moon distance" />
                      )}
                      <span
                        className="absolute left-0 top-0 h-full rounded-full"
                        style={{
                          width: `${Math.max(1.5, (a.missLunar / maxLd) * 100)}%`,
                          background: a.hazardous ? 'var(--sun-orange)' : 'linear-gradient(90deg, var(--neon-pink), var(--neon-violet))',
                        }}
                      />
                    </span>
                    <span className="text-right tabular-nums text-gray-300">{a.missLunar.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="glass-card p-4 sm:p-6">
            <h2 className="text-xl font-semibold mb-4">All approaches</h2>
            {list.length === 0 ? (
              <p className="text-sm text-gray-400">No close approaches in this window.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-400 border-b border-white/10">
                    <tr>
                      <th className="p-2 font-medium">Name</th>
                      <th className="p-2 font-medium">Closest approach (UTC)</th>
                      <th className="p-2 font-medium text-right">Size</th>
                      <th className="p-2 font-medium text-right">Speed</th>
                      <th className="p-2 font-medium text-right">Miss distance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {list.map((a) => (
                      <tr key={a.id} className={a.hazardous ? 'bg-[var(--sun-orange)]/5' : undefined}>
                        <td className="p-2">
                          <span className="flex items-center gap-1.5">
                            {a.hazardous && <AlertTriangle size={14} className="text-[var(--sun-orange)]" aria-label="Potentially hazardous" />}
                            {a.jplUrl ? (
                              <a href={a.jplUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--neon-pink)] inline-flex items-center gap-1">
                                {a.name} <ExternalLink size={12} className="opacity-50" />
                              </a>
                            ) : (
                              a.name
                            )}
                          </span>
                        </td>
                        <td className="p-2 whitespace-nowrap text-gray-300">{fmtDate(a.approachIso)}</td>
                        <td className="p-2 text-right whitespace-nowrap tabular-nums">{size(a.diameterMinM, a.diameterMaxM)}</td>
                        <td className="p-2 text-right whitespace-nowrap tabular-nums">{a.velocityKms.toFixed(1)} km/s</td>
                        <td className="p-2 text-right whitespace-nowrap tabular-nums">
                          {a.missLunar.toFixed(2)} LD
                          <span className="block text-xs text-gray-500">{nf.format(Math.round(a.missKm))} km</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
      <p className="text-xs text-gray-500">Sizes are estimates from brightness. Data cached for 1 hour.</p>
    </SpacePageShell>
  );
}
