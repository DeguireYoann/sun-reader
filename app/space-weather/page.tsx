import type { Metadata } from 'next';
import { auroraLatitude, getSpaceWeather, kpLevel } from '../lib/space/space-weather';
import { persistAfterResponse } from '../lib/server/db/background';
import { saveSpaceWeather } from '../lib/server/db/persist';
import SpacePageShell, { ErrorNote, StatCard } from '../components/space/SpacePageShell';
import KpChart from '../components/space/KpChart';
import Sparkline from '../components/space/Sparkline';
import AutoRefresh from '../components/space/AutoRefresh';

export const metadata: Metadata = {
  title: 'Space Weather · Sun Reader',
  description: 'Live Kp index, NOAA storm scales, solar wind and aurora forecast from NOAA SWPC.',
};

export const revalidate = 120;

const SCALE_INFO = {
  G: 'Geomagnetic storms',
  S: 'Solar radiation storms',
  R: 'Radio blackouts',
} as const;

function fmtUtc(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    hour12: false,
  }) + ' UTC';
}

export default async function SpaceWeatherPage() {
  const sw = await getSpaceWeather();
  persistAfterResponse('space-weather page', () => saveSpaceWeather(sw));
  const kp = sw.kpNow?.kp ?? sw.kpHistory.at(-1)?.kp ?? null;
  const level = kp !== null ? kpLevel(kp) : null;
  const maxForecast = sw.kpForecast.reduce((m, p) => Math.max(m, p.kp), 0);
  const wind = sw.solarWind;

  return (
    <SpacePageShell
      active="/space-weather"
      title={
        kp === null || !level
          ? 'Space weather right now'
          : kp >= 5
            ? `${level.label}: aurora possible down to ${auroraLatitude(kp)}° geomagnetic latitude`
            : `${level.label} skies, Kp ${kp.toFixed(1)}`
      }
      subtitle="Space weather · NOAA Space Weather Prediction Center"
    >
      <AutoRefresh seconds={300} />

      {sw.errors.length > 0 && (
        <ErrorNote>Some sources are temporarily unavailable: {sw.errors.join(', ')}. Showing what we could load.</ErrorNote>
      )}

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Current conditions">
        <StatCard
          label="Kp index (now)"
          value={kp !== null ? kp.toFixed(2) : '—'}
          hint={level ? `${level.label} · ${level.g}` : undefined}
          color={level?.color}
        />
        <StatCard
          label="Solar wind speed"
          value={wind?.speed != null ? Math.round(wind.speed).toString() : '—'}
          unit="km/s"
          hint={wind?.density != null ? `Density ${wind.density.toFixed(1)} p/cm³` : undefined}
          color={wind?.speed != null && wind.speed > 600 ? 'var(--sun-orange)' : undefined}
        />
        <StatCard
          label="IMF Bz"
          value={wind?.bz != null ? wind.bz.toFixed(1) : '—'}
          unit="nT"
          hint={wind?.bt != null ? `Bt ${wind.bt.toFixed(1)} nT · southward Bz favors aurora` : undefined}
          color={wind?.bz != null && wind.bz < -5 ? 'var(--neon-pink)' : undefined}
        />
        <StatCard
          label="Max Kp next 3 days"
          value={sw.kpForecast.length ? maxForecast.toFixed(2) : '—'}
          hint={sw.kpForecast.length ? kpLevel(maxForecast).label : undefined}
          color={sw.kpForecast.length ? kpLevel(maxForecast).color : undefined}
        />
      </section>

      {sw.scales && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="NOAA space weather scales">
          {(['G', 'S', 'R'] as const).map((k) => {
            const s = sw.scales![k];
            return (
              <div key={k} className="glass-card p-4 flex items-center gap-4">
                <span
                  className="w-14 h-14 shrink-0 rounded-xl flex items-center justify-center text-xl font-bold"
                  style={{ background: s.scale >= 3 ? 'var(--sun-red)' : s.scale >= 1 ? 'var(--sun-orange)' : 'rgba(255,255,255,0.08)' }}
                >
                  {k}{s.scale}
                </span>
                <div>
                  <p className="font-medium">{SCALE_INFO[k]}</p>
                  <p className="text-sm text-gray-400 capitalize">{s.text}</p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="glass-card p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="text-xl font-semibold">Planetary Kp index</h2>
          <p className="text-xs text-gray-400">3-hour values · dashed line = storm threshold (Kp 5)</p>
        </div>
        <KpChart history={sw.kpHistory} forecast={sw.kpForecast} />
      </section>

      {wind && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-card p-4">
            <h2 className="font-semibold">Solar wind speed · 24 h</h2>
            <p className="text-xs text-gray-400 mb-2">km/s, measured at L1 (~1.5 million km upstream)</p>
            <Sparkline series={wind.speedSeries} color="var(--sun-yellow)" label="Solar wind speed over 24 hours" />
          </div>
          <div className="glass-card p-4">
            <h2 className="font-semibold">IMF Bz · 24 h</h2>
            <p className="text-xs text-gray-400 mb-2">nT, below zero (southward) couples with Earth&apos;s field</p>
            <Sparkline series={wind.bzSeries} color="var(--neon-pink)" label="Interplanetary magnetic field Bz over 24 hours" zeroLine />
          </div>
        </section>
      )}

      <section className="glass-card p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
          <h2 className="text-xl font-semibold">Aurora forecast (30–90 min)</h2>
          <p className="text-xs text-gray-400">NOAA OVATION model</p>
        </div>
        {kp !== null && (
          <p className="text-sm text-gray-300 mb-4">
            With Kp {kp.toFixed(1)}, aurora may be overhead down to about{' '}
            <strong className="text-white">{auroraLatitude(kp)}° geomagnetic latitude</strong>.
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(['north', 'south'] as const).map((h) => (
            <figure key={h} className="rounded-xl overflow-hidden bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element -- same-origin proxy of a NOAA image refreshed every few minutes */}
              <img
                src={`/api/space-weather/aurora/${h}`}
                alt={`Aurora probability forecast, ${h}ern hemisphere`}
                loading="lazy"
                className="w-full aspect-square object-cover"
              />
              <figcaption className="p-2 text-xs text-gray-400 capitalize">{h}ern hemisphere</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <p className="text-xs text-gray-500">
        Updated {fmtUtc(sw.updatedAt)}{sw.kpNow && ` · latest Kp sample ${fmtUtc(sw.kpNow.time)}`} · refreshes every 5 min.
      </p>
    </SpacePageShell>
  );
}
