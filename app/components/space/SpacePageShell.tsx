import Link from 'next/link';
import { ArrowLeft, CloudLightning, Globe2, Orbit, Satellite } from 'lucide-react';

const TABS = [
  { href: '/space-weather', label: 'Space Weather', icon: CloudLightning },
  { href: '/iss', label: 'ISS Live', icon: Satellite },
  { href: '/asteroids', label: 'Asteroids', icon: Orbit },
  { href: '/satellites', label: 'Satellite Map', icon: Globe2 },
] as const;

export type SpaceTab = (typeof TABS)[number]['href'];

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
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="liquid-blob liquid-blob-1" />
        <div className="liquid-blob liquid-blob-2" />
        <div className="liquid-blob liquid-blob-3" />
      </div>

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--background)]/80 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto p-4 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors flex items-center gap-2"
          >
            <ArrowLeft size={20} />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <nav className="flex gap-1 overflow-x-auto" aria-label="Space sections">
            {TABS.map(({ href, label, icon: Icon }) => {
              const isActive = href === active;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-gradient-to-r from-[var(--neon-pink)]/20 to-[var(--neon-violet)]/20 border border-[var(--neon-pink)]/30 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={16} className={isActive ? 'text-[var(--neon-pink)]' : ''} />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-gray-400 mt-1">{subtitle}</p>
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
    <div className="glass-card p-4">
      <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-1 text-2xl font-bold" style={color ? { color } : undefined}>
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-gray-400">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="glass-card p-4 border border-[var(--sun-orange)]/40 text-sm text-[var(--sun-orange)]">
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
