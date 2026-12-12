// Client-side SGP4 propagation helpers built on satellite.js.
import {
  json2satrec,
  propagate,
  gstime,
  eciToEcf,
  eciToGeodetic,
  degreesLat,
  degreesLong,
  type SatRec,
  type OMMJsonObject,
} from 'satellite.js';
import type { SatelliteOMM } from './satellite-groups';

export const EARTH_RADIUS_KM = 6371;

export interface TrackedSatellite {
  omm: SatelliteOMM;
  satrec: SatRec;
}

export interface SatelliteState {
  /** Earth-fixed position in scene units (1 = Earth radius), three.js axes. */
  scene: [number, number, number];
  latitude: number;
  longitude: number;
  altitudeKm: number;
  speedKmS: number;
}

export function buildSatellites(omms: SatelliteOMM[]): TrackedSatellite[] {
  const out: TrackedSatellite[] = [];
  for (const omm of omms) {
    try {
      const satrec = json2satrec(omm as unknown as OMMJsonObject);
      if (satrec.error === 0) out.push({ omm, satrec });
    } catch {
      // Skip malformed element sets.
    }
  }
  return out;
}

/**
 * ECF (x toward 0°E, z toward North pole) to three.js scene axes, matching the
 * equirectangular texture on THREE.SphereGeometry (lon 0 at +x, east toward -z).
 */
function ecfToScene(x: number, y: number, z: number): [number, number, number] {
  return [x / EARTH_RADIUS_KM, z / EARTH_RADIUS_KM, -y / EARTH_RADIUS_KM];
}

export function stateAt(satrec: SatRec, date: Date, gmst = gstime(date)): SatelliteState | null {
  const pv = propagate(satrec, date);
  if (!pv || typeof pv.position !== 'object' || !pv.position) return null;
  const { position, velocity } = pv;
  if (!Number.isFinite(position.x)) return null;
  const ecf = eciToEcf(position, gmst);
  const geo = eciToGeodetic(position, gmst);
  const v = velocity as { x: number; y: number; z: number };
  return {
    scene: ecfToScene(ecf.x, ecf.y, ecf.z),
    latitude: degreesLat(geo.latitude),
    longitude: degreesLong(geo.longitude),
    altitudeKm: geo.height,
    speedKmS: Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z),
  };
}

/** Fast path for the point cloud: writes scene positions into `out`. */
export function writePositions(sats: TrackedSatellite[], date: Date, out: Float32Array) {
  const gmst = gstime(date);
  for (let i = 0; i < sats.length; i++) {
    const pv = propagate(sats[i].satrec, date);
    const p = pv?.position;
    if (p && typeof p === 'object' && Number.isFinite(p.x)) {
      const ecf = eciToEcf(p, gmst);
      const [x, y, z] = ecfToScene(ecf.x, ecf.y, ecf.z);
      out[i * 3] = x;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = z;
    } else {
      // Decayed or failed: hide inside the Earth.
      out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = 0;
    }
  }
}

/** Orbital period in minutes, from mean motion (rev/day). */
export function periodMinutes(omm: SatelliteOMM) {
  return 1440 / omm.MEAN_MOTION;
}

/** Earth-fixed ground path for one orbit, starting at `date`. */
export function orbitPath(sat: TrackedSatellite, date: Date, samples = 180): number[] {
  const periodMs = Math.min(periodMinutes(sat.omm), 1440) * 60_000;
  const pts: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = new Date(date.getTime() + (periodMs * i) / samples);
    const s = stateAt(sat.satrec, t);
    if (s) pts.push(...s.scene);
  }
  return pts;
}
