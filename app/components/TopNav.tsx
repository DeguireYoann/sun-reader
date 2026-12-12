'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Sun' },
  { href: '/ops', label: 'Ops' },
  { href: '/space-weather', label: 'Space weather' },
  { href: '/iss', label: 'ISS' },
  { href: '/asteroids', label: 'Asteroids' },
  { href: '/satellites', label: 'Satellites' },
  { href: '/world', label: 'World' },
  { href: '/outages', label: 'Outages' },
  { href: '/guide', label: 'Learn' },
] as const;

function UtcClock() {
  const [now, setNow] = useState('');
  useEffect(() => {
    const tick = () =>
      setNow(
        new Date().toLocaleTimeString('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' }) + ' UTC',
      );
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="hidden sm:inline text-[13px] text-[var(--text-muted)] tabular-nums" suppressHydrationWarning>
      {now}
    </span>
  );
}

/** Site-wide top navigation (Éruption redesign). */
export default function TopNav({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--background)]">
      <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="Sun Reader home">
          <span
            aria-hidden="true"
            className="h-7 w-7 rounded-full"
            style={{ background: 'radial-gradient(circle at 38% 38%, #ffe08a, #ff6a1a 60%, #c2300f)' }}
          />
          <span className="font-display hidden text-[17px] font-extrabold md:inline">Sun Reader</span>
        </Link>
        <nav aria-label="Sections" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {LINKS.map(({ href, label }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap px-3 py-2.5 text-[15px] transition-colors ${
                  active
                    ? 'text-[var(--foreground)] shadow-[inset_0_-2px_0_var(--sun-orange)]'
                    : 'text-[var(--text-soft)] hover:text-[var(--foreground)]'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <UtcClock />
        {children}
      </div>
    </header>
  );
}
