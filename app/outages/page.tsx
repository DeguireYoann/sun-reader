import type { Metadata } from 'next';
import { ExternalLink, ShieldAlert, Skull, Wifi } from 'lucide-react';
import { getOutagesReport } from '../lib/outages';
import { LEVEL_RANK, type Incident, type ProviderCategory, type ProviderStatus } from '../lib/outages/types';
import SpacePageShell, { ErrorNote, StatCard } from '../components/space/SpacePageShell';
import AutoRefresh from '../components/space/AutoRefresh';
import { LEVEL_STYLE, timeAgo } from '../components/outages/level';
import { persistAfterResponse } from '../lib/server/db/background';
import { saveOutagesReport } from '../lib/server/db/persist';

export const metadata: Metadata = {
  title: 'Outages · Sun Reader',
  description: 'Live status of AWS, Azure, Google Cloud, Cloudflare, GitHub and more, plus actively exploited vulnerabilities (CISA KEV) and country-level internet outages (IODA).',
};

export const revalidate = 180;

const CATEGORIES: ProviderCategory[] = ['Cloud', 'Dev & hosting', 'AI', 'Communication'];

function Dot({ color }: { color: string }) {
  return <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />;
}

function ProviderCard({ p }: { p: ProviderStatus }) {
  const style = LEVEL_STYLE[p.level];
  return (
    <a
      href={p.pageUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 rounded-[14px] bg-[var(--card)] p-4 transition-colors hover:bg-[#341509]"
    >
      <Dot color={style.color} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{p.name}</p>
        <p className="truncate text-[13px] text-[var(--text-soft)]" title={p.description}>
          <span className="sr-only">{style.label}: </span>
          {p.description}
        </p>
      </div>
      <ExternalLink size={14} aria-hidden="true" className="shrink-0 text-[var(--text-muted)] opacity-0 group-hover:opacity-100" />
    </a>
  );
}

export default async function OutagesPage() {
  const report = await getOutagesReport();
  persistAfterResponse('outage incidents', () => saveOutagesReport(report));
  const now = new Date(report.updatedAt).getTime();
  const { providers, kev, internet } = report;

  const degraded = providers.filter((p) => LEVEL_RANK[p.level] >= LEVEL_RANK.minor);
  const incidents: (Incident & { provider: string })[] = providers
    .flatMap((p) => p.incidents.map((i) => ({ ...i, provider: p.name })))
    .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  const maxScore = Math.max(1, ...(internet ?? []).map((o) => o.score));

  return (
    <SpacePageShell
      active="/outages"
      title={
        degraded.length === 0
          ? 'All tracked services are up'
          : `${degraded.length} of ${providers.length} services report issues`
      }
      subtitle="Outages · cloud status pages, CISA and IODA"
    >
      <AutoRefresh seconds={180} />

      {report.errors.length > 0 && (
        <ErrorNote>Some sources are temporarily unavailable: {report.errors.join(', ')}. Showing what we could load.</ErrorNote>
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Summary">
        <StatCard
          label="Services with issues"
          value={`${degraded.length}/${providers.length}`}
          hint={degraded.length ? degraded.map((p) => p.name).join(', ') : 'Everything operational'}
          color={degraded.length ? 'var(--sun-orange)' : '#6fcf8e'}
        />
        <StatCard label="Open incidents" value={incidents.length.toString()} hint="Across all status pages" />
        <StatCard
          label="Exploited CVEs (30 days)"
          value={kev ? kev.addedLast30Days.toString() : '—'}
          hint={kev ? `${kev.total.toLocaleString('en-US')} in the CISA catalog` : undefined}
          color={kev && kev.addedLast30Days > 0 ? 'var(--sun-yellow)' : undefined}
        />
        <StatCard
          label="Countries with internet drops"
          value={internet ? internet.length.toString() : '—'}
          hint="Last 24 h · IODA"
          color={internet && internet.length > 0 ? 'var(--orbit)' : undefined}
        />
      </section>

      <section className="space-y-4" aria-label="Service status">
        {CATEGORIES.map((cat) => {
          const list = providers.filter((p) => p.category === cat);
          if (!list.length) return null;
          return (
            <div key={cat}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[var(--text-muted)]">{cat}</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {list.map((p) => (
                  <ProviderCard key={p.id} p={p} />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="glass-card p-4 sm:p-6">
        <h2 className="mb-4 text-xl font-semibold">Open incidents</h2>
        {incidents.length === 0 ? (
          <p className="text-sm text-[var(--text-soft)]">No open incidents on the tracked status pages. Quiet day on the internet.</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {incidents.map((i) => (
              <li key={`${i.provider}-${i.id}`} className="flex gap-3 py-3">
                <span className="mt-1.5">
                  <Dot color={LEVEL_STYLE[i.level].color} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <strong className="font-semibold">{i.provider}</strong>
                    <span className="text-[var(--text-muted)]"> · {LEVEL_STYLE[i.level].label}{i.status && ` · ${i.status}`}</span>
                  </p>
                  <p className="mt-0.5 font-medium">
                    {i.url ? (
                      <a href={i.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {i.title}
                      </a>
                    ) : (
                      i.title
                    )}
                  </p>
                  {i.detail && <p className="mt-1 text-[13px] text-[var(--text-soft)]">{i.detail}</p>}
                </div>
                <span className="shrink-0 text-xs text-[var(--text-muted)] tabular-nums">
                  {timeAgo(i.updatedAt ?? i.startedAt, now)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="glass-card p-4 sm:p-6">
          <div className="mb-1 flex items-center gap-2">
            <ShieldAlert size={18} aria-hidden="true" className="text-[var(--sun-yellow)]" />
            <h2 className="text-xl font-semibold">Actively exploited vulnerabilities</h2>
          </div>
          <p className="mb-4 text-xs text-[var(--text-muted)]">
            Latest additions to the CISA Known Exploited Vulnerabilities catalog{kev?.catalogVersion && ` · v${kev.catalogVersion}`}
          </p>
          {!kev ? (
            <p className="text-sm text-[var(--text-soft)]">CISA catalog unavailable right now.</p>
          ) : (
            <ul className="space-y-3">
              {kev.latest.map((v) => (
                <li key={v.cveId} className="rounded-[12px] bg-[var(--card)] p-3">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <a
                      href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(v.cveId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-sm font-semibold text-[var(--sun-yellow)] hover:underline"
                    >
                      {v.cveId}
                    </a>
                    <span className="text-sm font-medium">
                      {v.vendor} {v.product}
                    </span>
                    {v.ransomware && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#3d1208] px-2 py-0.5 text-[11px] text-[#ff8a5c]">
                        <Skull size={11} aria-hidden="true" /> Ransomware
                      </span>
                    )}
                    <span className="ml-auto text-xs text-[var(--text-muted)] tabular-nums">Added {v.dateAdded}</span>
                  </div>
                  {v.description && <p className="mt-1 text-[13px] text-[var(--text-soft)]">{v.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass-card p-4 sm:p-6">
          <div className="mb-1 flex items-center gap-2">
            <Wifi size={18} aria-hidden="true" className="text-[var(--orbit)]" />
            <h2 className="text-xl font-semibold">Internet outages by country</h2>
          </div>
          <p className="mb-4 text-xs text-[var(--text-muted)]">Last 24 h · Georgia Tech IODA (BGP, active probing, telescope)</p>
          {!internet ? (
            <p className="text-sm text-[var(--text-soft)]">IODA unavailable right now.</p>
          ) : internet.length === 0 ? (
            <p className="text-sm text-[var(--text-soft)]">No country-level outage detected in the last 24 hours.</p>
          ) : (
            <ul className="space-y-2.5">
              {internet.map((o) => (
                <li key={o.countryCode} className="text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <a
                      href={`https://ioda.inetintel.cc.gatech.edu/country/${o.countryCode}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="truncate font-medium hover:underline"
                    >
                      {o.countryName}
                    </a>
                    <span className="shrink-0 text-xs text-[var(--text-muted)]">
                      {o.startedAt ? timeAgo(o.startedAt, now) : ''}
                      {o.sources.length > 0 && ` · ${o.sources.join(', ')}`}
                    </span>
                  </div>
                  <span className="mt-1 block h-2 rounded-full bg-white/5" aria-hidden="true">
                    <span
                      className="block h-full rounded-full bg-[var(--orbit)]"
                      style={{ width: `${Math.max(4, (Math.log10(1 + o.score) / Math.log10(1 + maxScore)) * 100)}%` }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Sources: official status pages (AWS Health, Azure, Google Cloud, Statuspage APIs), CISA KEV, IODA. Microsoft 365 has no public status API. Refreshes every 3 min.
      </p>
    </SpacePageShell>
  );
}
