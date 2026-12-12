import TopNav from '../TopNav';

export type SpaceTab = '/space-weather' | '/iss' | '/asteroids' | '/satellites' | '/world' | '/outages';

/** Pages about Earth's neighbourhood use the cool Orbite accent; the rest stay solar. */
const ORBIT_TABS: readonly SpaceTab[] = ['/iss', '/satellites', '/world'];

export default function SpacePageShell({
  active,
  title,
  subtitle,
  children,
}: {
  active: SpaceTab;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const orbit = ORBIT_TABS.includes(active);
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <TopNav />
      <main className="mx-auto max-w-[1240px] space-y-6 px-4 py-10 sm:px-6">
        <div className="max-w-[820px]">
          <p className="text-[15px] font-semibold" style={{ color: orbit ? 'var(--orbit)' : 'var(--sun-yellow)' }}>
            {subtitle}
          </p>
          <h1 className="mt-2 text-[clamp(32px,4.5vw,48px)] font-extrabold leading-[1.05]">{title}</h1>
        </div>
        {children}
      </main>
    </div>
  );
}

export function StatCard({
  label,
  value,
  unit,
  hint,
  color,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  color?: string;
}) {
  return (
    <div className="rounded-[18px] bg-[var(--card)] p-5">
      <p className="text-sm text-[var(--text-soft)]">{label}</p>
      <p className="font-display mt-1 text-[32px] font-extrabold leading-tight" style={color ? { color } : undefined}>
        {value}
        {unit && <span className="ml-1 font-sans text-sm font-normal text-[var(--text-soft)]">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-[13px] text-[var(--text-soft)]">{hint}</p>}
    </div>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="rounded-[14px] border border-[#7a2a12] bg-[#3d1208] p-4 text-sm text-[#ff8a5c]">
      {children}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--background)] p-6" aria-busy="true" aria-live="polite">
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="h-10 w-72 rounded-lg bg-white/10" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-white/5" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-white/5" />
        <span className="sr-only">Loading…</span>
      </div>
    </div>
  );
}
