import { KpPoint, kpLevel } from '../../lib/space/space-weather';

const fmt = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
  hour12: false,
});

/** Bar chart of 3-hour Kp values: observed (solid) then NOAA forecast (hatched). */
export default function KpChart({ history, forecast }: { history: KpPoint[]; forecast: KpPoint[] }) {
  const points = [...history.slice(-40), ...forecast.slice(0, 24)];
  if (!points.length) return <p className="text-sm text-gray-400">No Kp data available.</p>;

  const W = 720;
  const H = 200;
  const pad = { l: 28, r: 8, t: 8, b: 22 };
  const bw = (W - pad.l - pad.r) / points.length;
  const y = (kp: number) => pad.t + (H - pad.t - pad.b) * (1 - kp / 9);
  const firstForecast = points.findIndex((p) => p.kind === 'predicted');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Planetary Kp index, last days and forecast">
      <defs>
        <pattern id="kp-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2" height="4" fill="white" fillOpacity="0.5" />
        </pattern>
      </defs>
      {[0, 3, 5, 7, 9].map((k) => (
        <g key={k}>
          <line x1={pad.l} x2={W - pad.r} y1={y(k)} y2={y(k)} stroke={k === 5 ? "#ff8a5c" : "#4a2014"} strokeOpacity={k === 5 ? 0.9 : 1} strokeDasharray={k === 5 ? '4 4' : undefined} />
          <text x={pad.l - 6} y={y(k) + 4} textAnchor="end" fontSize="10" fill="#a8826a">{k}</text>
        </g>
      ))}
      {firstForecast > 0 && (
        <>
          <line x1={pad.l + firstForecast * bw} x2={pad.l + firstForecast * bw} y1={pad.t} y2={H - pad.b} stroke="white" strokeOpacity="0.4" />
          <text x={pad.l + firstForecast * bw + 4} y={pad.t + 10} fontSize="10" fill="#a8826a">forecast →</text>
        </>
      )}
      {points.map((p, i) => {
        const x = pad.l + i * bw + 1;
        const h = Math.max(1, H - pad.b - y(p.kp));
        const color = kpLevel(p.kp).color;
        return (
          <g key={p.time + i}>
            <title>{`${fmt.format(new Date(p.time))} UTC · Kp ${p.kp.toFixed(2)}${p.kind === 'predicted' ? ' (forecast)' : ''}`}</title>
            <rect x={x} y={y(p.kp)} width={Math.max(1, bw - 2)} height={h} rx="1.5" fill={color} fillOpacity={p.kind === 'predicted' ? 0.45 : 0.9} />
            {p.kind === 'predicted' && <rect x={x} y={y(p.kp)} width={Math.max(1, bw - 2)} height={h} fill="url(#kp-hatch)" />}
          </g>
        );
      })}
      {points
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => new Date(p.time).getUTCHours() === 0)
        .map(({ p, i }) => (
          <text key={'d' + p.time} x={pad.l + i * bw} y={H - 6} fontSize="10" fill="#a8826a">
            {new Date(p.time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}
          </text>
        ))}
    </svg>
  );
}
