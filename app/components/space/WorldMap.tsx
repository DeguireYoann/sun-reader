import { WORLD_LAND_PATH } from '../../lib/geo/world-land';

/** Equirectangular world map (viewBox 0 0 360 180). Children are drawn on top in lon+180 / 90-lat coordinates. */
export default function WorldMap({ children, label }: { children?: React.ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 360 180" className="w-full h-auto block" role="img" aria-label={label}>
      <rect width="360" height="180" fill="#0b1630" />
      {[-60, -30, 0, 30, 60].map((lat) => (
        <line key={'lat' + lat} x1="0" x2="360" y1={90 - lat} y2={90 - lat} stroke="white" strokeOpacity={lat === 0 ? 0.18 : 0.07} strokeWidth="0.3" />
      ))}
      {[-120, -60, 0, 60, 120].map((lon) => (
        <line key={'lon' + lon} y1="0" y2="180" x1={lon + 180} x2={lon + 180} stroke="white" strokeOpacity="0.07" strokeWidth="0.3" />
      ))}
      <path d={WORLD_LAND_PATH} fill="#1e3a5f" stroke="#4c7cdc" strokeOpacity="0.5" strokeWidth="0.2" />
      {children}
    </svg>
  );
}

export const toXY = (lat: number, lon: number) => ({ x: lon + 180, y: 90 - lat });

/** Splits a lat/lon path into SVG path data, breaking where it crosses the antimeridian. */
export function pathAcrossAntimeridian(points: { latitude: number; longitude: number }[]): string {
  let d = '';
  points.forEach((p, i) => {
    const { x, y } = toXY(p.latitude, p.longitude);
    const prev = points[i - 1];
    const jump = !prev || Math.abs(prev.longitude - p.longitude) > 180;
    d += `${jump ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
  });
  return d;
}
