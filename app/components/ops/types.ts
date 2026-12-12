export type LayerId = 'satellites' | 'quakes' | 'disasters' | 'natural';

export interface Marker {
  id: string;
  layer: LayerId;
  lat: number;
  lon: number;
  color: string;
  /** 1 = normal, larger values draw a bigger dot. */
  weight: number;
  label: string;
  sub: string;
  url?: string | null;
  /** Draws a pulsing ring: red alerts, strong quakes. */
  pulse?: boolean;
}

/** lat/lon in degrees to scene axes used by the textured sphere (lon 0 at +x, east toward -z). */
export function latLonToScene(lat: number, lon: number, r = 1.006): [number, number, number] {
  const la = (lat * Math.PI) / 180;
  const lo = (lon * Math.PI) / 180;
  return [r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)];
}
