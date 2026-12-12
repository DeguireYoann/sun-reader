'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, Satellite, Search, Loader2, AlertTriangle, Gauge } from 'lucide-react';
import {
  DEFAULT_GROUP,
  SATELLITE_GROUPS,
  getGroup,
  type SatellitesResponse,
} from '../../lib/satellite-groups';
import { buildSatellites, periodMinutes, stateAt, type SatelliteState, type TrackedSatellite } from '../../lib/orbit';

const SatelliteGlobe = dynamic(() => import('./SatelliteGlobe'), {
  ssr: false,
  loading: () => <GlobePlaceholder label="Loading globe…" />,
});

const SPEEDS = [1, 10, 60, 300];
const ISS_NORAD_ID = 25544;

/** Only called from effects and event handlers, never during render. */
function nowMs() {
  return Date.now();
}

function GlobePlaceholder({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center text-gray-400 gap-2">
      <Loader2 className="animate-spin" size={18} /> {label}
    </div>
  );
}

function fmt(n: number, digits = 1) {
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export default function SatelliteTracker() {
  const [groupId, setGroupId] = useState(DEFAULT_GROUP);
  const [satellites, setSatellites] = useState<TrackedSatellite[]>([]);
  const [meta, setMeta] = useState<{ total: number; fetchedAt: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [speed, setSpeed] = useState(1);
  const [live, setLive] = useState<SatelliteState | null>(null);
  const [simLabel, setSimLabel] = useState('');

  // Simulated clock: real time, optionally accelerated.
  // realAnchor 0 means "follow real time".
  const clock = useRef({ realAnchor: 0, simAnchor: 0, speed: 1 });
  const getSimDate = useCallback(() => {
    const c = clock.current;
    if (c.realAnchor === 0) return new Date();
    return new Date(c.simAnchor + (nowMs() - c.realAnchor) * c.speed);
  }, []);

  const changeSpeed = (s: number) => {
    const sim = getSimDate();
    clock.current = { realAnchor: nowMs(), simAnchor: sim.getTime(), speed: s };
    setSpeed(s);
  };
  const resetToNow = () => {
    clock.current = { realAnchor: 0, simAnchor: 0, speed: 1 };
    setSpeed(1);
  };

  const group = getGroup(groupId) ?? SATELLITE_GROUPS[0];

  const selectGroup = (id: string) => {
    if (id === groupId) return;
    setLoading(true);
    setError(null);
    setSelectedIndex(null);
    setSatellites([]);
    setGroupId(id);
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/satellites?group=${encodeURIComponent(groupId)}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `HTTP ${res.status}`);
        return res.json() as Promise<SatellitesResponse>;
      })
      .then((data) => {
        const sats = buildSatellites(data.satellites);
        setSatellites(sats);
        setMeta({ total: data.total, fetchedAt: data.fetchedAt });
        const iss = sats.findIndex((s) => s.omm.NORAD_CAT_ID === ISS_NORAD_ID);
        setSelectedIndex(iss >= 0 ? iss : null);
      })
      .catch((e: Error) => {
        if (e.name !== 'AbortError') {
          setSatellites([]);
          setError(e.message || 'Failed to load satellites');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [groupId]);

  // Live telemetry for the selected satellite + clock label.
  useEffect(() => {
    const tick = () => {
      const date = getSimDate();
      setSimLabel(date.toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
      const sat = selectedIndex !== null ? satellites[selectedIndex] : null;
      setLive(sat ? stateAt(sat.satrec, date) : null);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [selectedIndex, satellites, getSimDate]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = satellites.map((s, i) => ({ s, i }));
    const hits = q
      ? list.filter(({ s }) => s.omm.OBJECT_NAME.toLowerCase().includes(q) || String(s.omm.NORAD_CAT_ID).includes(q))
      : list;
    return hits.slice(0, 200);
  }, [satellites, query]);

  const selected = selectedIndex !== null ? satellites[selectedIndex] : null;

  return (
    <div className="min-h-screen bg-[var(--background)] flex flex-col">
      <header className="sticky top-0 z-40 p-4 flex flex-wrap items-center gap-4 border-b border-white/10 bg-[var(--background)]/80 backdrop-blur-lg">
        <Link href="/" className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors flex items-center gap-2">
          <ArrowLeft size={20} />
          <span className="hidden sm:inline">Back to Dashboard</span>
        </Link>
        <div className="flex items-center gap-2">
          <Satellite className="text-[var(--neon-blue)]" size={24} />
          <h1 className="text-xl font-bold">Live Satellite Map</h1>
        </div>
        <div className="ml-auto text-xs text-gray-400 font-mono">{simLabel}</div>
      </header>

      {/* Group chips */}
      <div className="px-4 py-3 flex gap-2 overflow-x-auto border-b border-white/10">
        {SATELLITE_GROUPS.map((g) => (
          <button
            key={g.id}
            onClick={() => selectGroup(g.id)}
            title={g.description}
            className={`shrink-0 px-3 py-1.5 rounded-full text-sm border transition-colors ${
              g.id === groupId ? 'bg-white/15 border-white/40 text-white' : 'border-white/10 text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="inline-block w-2 h-2 rounded-full mr-2 align-middle" style={{ background: g.color }} />
            {g.label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Globe */}
        <div className="relative flex-1 min-h-[55vh] lg:min-h-0">
          {error ? (
            <div className="absolute inset-0 flex items-center justify-center text-[var(--sun-red)] gap-2 p-6 text-center">
              <AlertTriangle size={18} /> {error}
            </div>
          ) : (
            <SatelliteGlobe
              satellites={satellites}
              color={group.color}
              getSimDate={getSimDate}
              selectedIndex={selectedIndex}
              onSelect={setSelectedIndex}
            />
          )}
          {loading && !error && <GlobePlaceholder label={`Loading ${group.label}…`} />}

          {/* Time controls */}
          <div className="absolute bottom-4 left-4 flex items-center gap-1 glass-card p-1.5 text-xs">
            <Gauge size={14} className="mx-1 text-gray-400" />
            {SPEEDS.map((s) => (
              <button
                key={s}
                onClick={() => changeSpeed(s)}
                className={`px-2 py-1 rounded-md ${s === speed ? 'bg-white/20 text-white' : 'text-gray-400 hover:text-white'}`}
              >
                {s}×
              </button>
            ))}
            <button onClick={resetToNow} className="px-2 py-1 rounded-md text-gray-400 hover:text-white">
              Now
            </button>
          </div>
          <div className="absolute top-3 right-4 text-[10px] text-gray-500">
            Orbital data: CelesTrak · SGP4 via satellite.js
          </div>
        </div>

        {/* Side panel */}
        <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col lg:max-h-[calc(100vh-130px)]">
          <div className="p-4 space-y-3 border-b border-white/10">
            <p className="text-sm text-gray-400">{group.description}</p>
            {meta && (
              <p className="text-xs text-gray-500">
                {satellites.length} shown
                {meta.total > satellites.length && ` of ${meta.total}`} · elements fetched{' '}
                {new Date(meta.fetchedAt).toLocaleString()}
              </p>
            )}
          </div>

          {selected && (
            <div className="p-4 border-b border-white/10">
              <div className="glass-card p-4 space-y-3">
                <div>
                  <h2 className="font-bold text-lg leading-tight">{selected.omm.OBJECT_NAME}</h2>
                  <p className="text-xs text-gray-400">
                    NORAD {selected.omm.NORAD_CAT_ID} · COSPAR {selected.omm.OBJECT_ID}
                  </p>
                </div>
                {live ? (
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <Stat label="Latitude" value={`${fmt(live.latitude, 2)}°`} />
                    <Stat label="Longitude" value={`${fmt(live.longitude, 2)}°`} />
                    <Stat label="Altitude" value={`${fmt(live.altitudeKm, 0)} km`} />
                    <Stat label="Speed" value={`${fmt(live.speedKmS, 2)} km/s`} />
                    <Stat label="Period" value={`${fmt(periodMinutes(selected.omm), 1)} min`} />
                    <Stat label="Inclination" value={`${fmt(selected.omm.INCLINATION, 1)}°`} />
                  </dl>
                ) : (
                  <p className="text-sm text-gray-400">Position unavailable (decayed or stale elements).</p>
                )}
              </div>
            </div>
          )}

          <div className="p-4 pb-2">
            <label className="relative block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or NORAD id"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-white/30"
              />
            </label>
          </div>
          <ul className="flex-1 overflow-y-auto px-2 pb-4 max-h-80 lg:max-h-none">
            {filtered.map(({ s, i }) => (
              <li key={s.omm.NORAD_CAT_ID}>
                <button
                  onClick={() => setSelectedIndex(i)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm flex justify-between gap-2 ${
                    i === selectedIndex ? 'bg-white/15 text-white' : 'text-gray-300 hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">{s.omm.OBJECT_NAME}</span>
                  <span className="text-xs text-gray-500 font-mono">{s.omm.NORAD_CAT_ID}</span>
                </button>
              </li>
            ))}
            {!loading && filtered.length === 0 && <li className="px-3 py-2 text-sm text-gray-500">No match.</li>}
          </ul>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="font-mono">{value}</dd>
    </div>
  );
}
