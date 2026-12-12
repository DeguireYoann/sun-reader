/** Minimal SVG line chart for a time series. Optional zero line for signed values (e.g. Bz). */
export default function Sparkline({
  series,
  color,
  label,
  zeroLine = false,
}: {
  series: { time: string; value: number }[];
  color: string;
  label: string;
  zeroLine?: boolean;
}) {
  if (series.length < 2) return <p className="text-sm text-gray-400">No data.</p>;
  const W = 340;
  const H = 80;
  const values = series.map((s) => s.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (zeroLine) {
    const m = Math.max(Math.abs(min), Math.abs(max), 1);
    min = -m;
    max = m;
  }
  const span = max - min || 1;
  const x = (i: number) => (i / (series.length - 1)) * W;
  const y = (v: number) => 4 + (H - 8) * (1 - (v - min) / span);
  const d = series.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s.value).toFixed(1)}`).join('');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20" preserveAspectRatio="none" role="img" aria-label={label}>
      {zeroLine && <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="white" strokeOpacity="0.25" strokeDasharray="3 3" />}
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
