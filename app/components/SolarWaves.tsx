/** Minimalist Sun: a flat disc ringed by wavy "solar waves" (Éruption redesign). */

const SIZE = 760;
const C = SIZE / 2;
const R = 170;

// Precomputed once: 9 wavy rings fading outward, alternating gold and orange.
const WAVES = Array.from({ length: 9 }, (_, k) => {
  const r = R + 26 + k * 22;
  const amp = 5 + k * 1.4;
  const n = 10 + (k % 3) * 2;
  const phase = k * 0.7;
  const pts: string[] = [];
  for (let i = 0; i <= 360; i += 3) {
    const t = (i * Math.PI) / 180;
    const rr = r + amp * Math.sin(n * t + phase);
    pts.push(`${(C + rr * Math.cos(t)).toFixed(1)} ${(C + rr * Math.sin(t)).toFixed(1)}`);
  }
  return {
    d: `M${pts.join(' L')} Z`,
    stroke: k % 2 === 0 ? 'var(--sun-yellow)' : 'var(--sun-orange)',
    width: (2.4 - k * 0.15).toFixed(2),
    opacity: Math.max(0.08, 0.85 - k * 0.09).toFixed(2),
  };
});

export default function SolarWaves({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={className} aria-hidden="true">
      <defs>
        <radialGradient id="sun-disc" cx="0.4" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#ffb020" />
          <stop offset="1" stopColor="#ff6a1a" />
        </radialGradient>
      </defs>
      <g className="solar-waves">
        {WAVES.map((w, i) => (
          <path key={i} d={w.d} fill="none" stroke={w.stroke} strokeWidth={w.width} opacity={w.opacity} />
        ))}
      </g>
      <circle cx={C} cy={C} r={R} fill="url(#sun-disc)" />
    </svg>
  );
}
