'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { IssPosition } from '../../lib/space/iss';
import { nightPolygon } from '../../lib/space/sun-position';
import WorldMap, { pathAcrossAntimeridian, toXY } from './WorldMap';
import { ErrorNote, StatCard } from './SpacePageShell';

const POLL_MS = 5000;
const TRACK_MS = 5 * 60_000;
const TRAIL_MAX = 120;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

function isPosition(v: unknown): v is IssPosition {
  const p = v as IssPosition;
  return !!p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Number.isFinite(p.timestamp);
}

export default function IssTracker() {
  const [pos, setPos] = useState<IssPosition | null>(null);
  const [trail, setTrail] = useState<IssPosition[]>([]);
  const [track, setTrack] = useState<IssPosition[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const failures = useRef(0);

  const poll = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const p = await getJson<unknown>('/api/iss');
      if (!isPosition(p)) throw new Error('bad payload');
      failures.current = 0;
      setError(null);
      setPos(p);
      setNow(new Date());
      setTrail((t) => (t.at(-1)?.timestamp === p.timestamp ? t : [...t, p].slice(-TRAIL_MAX)));
    } catch {
      failures.current += 1;
      if (failures.current >= 2) setError('Live ISS position is temporarily unavailable. Retrying…');
    }
  }, []);

  const loadTrack = useCallback(async () => {
    try {
      const t = await getJson<unknown>('/api/iss/track');
      if (Array.isArray(t)) setTrack(t.filter(isPosition));
    } catch {
      /* the track is optional: keep the live marker even if it fails */
    }
  }, []);

  useEffect(() => {
    // Initial fetch + polling. setState calls happen after the awaited fetch, not synchronously.
    const first = setTimeout(() => {
      void poll();
      void loadTrack();
    }, 0);
    const a = setInterval(poll, POLL_MS);
    const b = setInterval(loadTrack, TRACK_MS);
    return () => {
      clearTimeout(first);
      clearInterval(a);
      clearInterval(b);
    };
  }, [poll, loadTrack]);

  const night = useMemo(() => nightPolygon(now), [now]);
  const nowSec = now.getTime() / 1000;
  const past = track.filter((p) => p.timestamp <= nowSec);
  const future = track.filter((p) => p.timestamp >= nowSec);
  if (pos) {
    past.push(pos);
    future.unshift(pos);
  }
  const marker = pos ? toXY(pos.latitude, pos.longitude) : null;

  return (
    <div className="space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-live="polite">
        <StatCard label="Latitude" value={pos ? `${pos.latitude.toFixed(2)}°` : '—'} hint={pos ? (pos.latitude >= 0 ? 'North' : 'South') : undefined} />
        <StatCard label="Longitude" value={pos ? `${pos.longitude.toFixed(2)}°` : '—'} hint={pos ? (pos.longitude >= 0 ? 'East' : 'West') : undefined} />
        <StatCard label="Altitude" value={pos ? Math.round(pos.altitude).toString() : '—'} unit="km" />
        <StatCard
          label="Speed"
          value={pos ? Math.round(pos.velocity).toLocaleString('en-US') : '—'}
          unit="km/h"
          hint={pos ? (pos.visibility === 'daylight' ? 'In sunlight' : pos.visibility === 'eclipsed' ? "In Earth's shadow" : undefined) : undefined}
        />
      </section>

      <section className="panel-orbit p-2 sm:p-4">
        <div className="rounded-xl overflow-hidden">
          <WorldMap label="World map showing the current ISS position and ground track">
            <polygon points={night} fill="#061017" fillOpacity="0.55" />
            {past.length > 1 && (
              <path d={pathAcrossAntimeridian(past)} fill="none" stroke="var(--orbit)" strokeWidth="0.8" strokeOpacity="1" />
            )}
            {future.length > 1 && (
              <path d={pathAcrossAntimeridian(future)} fill="none" stroke="var(--orbit)" strokeOpacity="0.7" strokeWidth="0.6" strokeDasharray="0.5 2" strokeLinecap="round" />
            )}
            {trail.length > 1 && (
              <path d={pathAcrossAntimeridian(trail)} fill="none" stroke="white" strokeWidth="0.9" />
            )}
            {marker && (
              <g transform={`translate(${marker.x} ${marker.y})`}>
                <circle r="6" fill="var(--orbit)" fillOpacity="0.2">
                  <animate attributeName="r" values="3;7;3" dur="2s" repeatCount="indefinite" />
                </circle>
                <circle r="2" fill="var(--orbit)" stroke="#061620" strokeWidth="0.6" />
              </g>
            )}
          </WorldMap>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 px-1 text-xs text-gray-400">
          <span className="flex items-center gap-1"><span className="inline-block w-4 h-0.5 bg-[var(--orbit)]" /> last 45 min</span>
          <span className="flex items-center gap-1"><span className="inline-block w-4 border-t border-dashed border-[var(--neon-blue)]" /> next 90 min</span>
          <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm bg-black/60 border border-white/20" /> night side</span>
          <span className="ml-auto flex items-center gap-1">
            <RefreshCw size={12} className={pos ? 'animate-spin [animation-duration:5s]' : ''} />
            {pos ? `Updated ${new Date(pos.timestamp * 1000).toLocaleTimeString()}` : 'Locating the ISS…'}
          </span>
        </div>
      </section>
    </div>
  );
}
