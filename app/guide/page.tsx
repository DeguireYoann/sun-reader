import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CloudLightning,
  Database,
  Flame,
  Globe,
  Orbit,
  Rocket,
  Satellite,
  ServerCrash,
  Sun,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import TopNav from '../components/TopNav';

export const metadata: Metadata = {
  title: 'Learn · Sun Reader',
  description:
    'How to read every page of Sun Reader: solar flares, CMEs, geomagnetic storms, the ISS, asteroids, satellites, world events and internet outages.',
};

type Tone = 'sun' | 'orbit';

const TOC: { group: string; tone: Tone; items: { id: string; label: string }[] }[] = [
  {
    group: 'The Sun',
    tone: 'sun',
    items: [
      { id: 'space-weather', label: 'Space weather' },
      { id: 'flares', label: 'Solar flares' },
      { id: 'cme', label: 'CMEs' },
      { id: 'storms', label: 'Geomagnetic storms' },
      { id: 'solar-wind', label: 'Solar wind' },
    ],
  },
  {
    group: 'Near Earth',
    tone: 'orbit',
    items: [
      { id: 'iss', label: 'ISS' },
      { id: 'asteroids', label: 'Asteroids' },
      { id: 'satellites', label: 'Satellites' },
    ],
  },
  {
    group: 'On Earth',
    tone: 'orbit',
    items: [
      { id: 'world', label: 'World events' },
      { id: 'outages', label: 'Outages' },
    ],
  },
  { group: 'Behind the scenes', tone: 'sun', items: [{ id: 'sources', label: 'Data sources' }] },
];

const accent = (tone: Tone) => (tone === 'orbit' ? 'var(--orbit)' : 'var(--sun-orange)');

function Section({
  id,
  icon: Icon,
  tone = 'sun',
  kicker,
  title,
  href,
  hrefLabel,
  children,
}: {
  id: string;
  icon: LucideIcon;
  tone?: Tone;
  kicker: string;
  title: string;
  href?: string;
  hrefLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`${tone === 'orbit' ? 'panel-orbit' : 'panel'} scroll-mt-24 p-6 sm:p-8`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-[720px]">
          <p className="flex items-center gap-2 text-[14px] font-semibold" style={{ color: accent(tone) }}>
            <Icon size={18} aria-hidden="true" />
            {kicker}
          </p>
          <h2 id={`${id}-title`} className="mt-2 text-[clamp(22px,2.6vw,30px)] font-extrabold leading-tight">
            {title}
          </h2>
        </div>
        {href && (
          <Link href={href} className={tone === 'orbit' ? 'btn-orbit' : 'btn-primary'}>
            {hrefLabel ?? 'Open the live page'} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="mt-5 space-y-4 text-[16px] leading-relaxed text-[var(--text-soft)]">{children}</div>
    </section>
  );
}

function Fact({ label, value, hint, tone = 'sun' }: { label: string; value: string; hint?: string; tone?: Tone }) {
  return (
    <div className={`rounded-[14px] p-4 ${tone === 'orbit' ? 'bg-[#13232e]' : 'bg-[var(--card)]'}`}>
      <p className="text-[13px] text-[var(--text-muted)]">{label}</p>
      <p className="font-display mt-1 text-[22px] font-extrabold leading-tight text-[var(--foreground)]">{value}</p>
      {hint && <p className="mt-1 text-[13px]">{hint}</p>}
    </div>
  );
}

function Callout({ title, children, tone = 'sun' }: { title: string; children: React.ReactNode; tone?: Tone }) {
  return (
    <div
      className="rounded-[14px] border-l-4 p-4 text-[15px]"
      style={{
        borderColor: accent(tone),
        background: tone === 'orbit' ? 'rgba(124,196,232,0.08)' : 'rgba(255,106,26,0.08)',
      }}
    >
      <p className="font-semibold text-[var(--foreground)]">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

const FLARES = [
  { cls: 'X', name: 'Extreme', flux: '≥ 10⁻⁴ W/m²', effect: 'Planet-wide HF radio blackouts, long radiation storms (R3 to R5).', color: 'var(--g5)' },
  { cls: 'M', name: 'Medium', flux: '10⁻⁵ to 10⁻⁴', effect: 'Brief radio blackouts near the poles (R1 to R2).', color: 'var(--g3)' },
  { cls: 'C', name: 'Common', flux: '10⁻⁶ to 10⁻⁵', effect: 'Small, few noticeable effects on Earth.', color: 'var(--g1)' },
  { cls: 'B', name: 'Background', flux: '10⁻⁷ to 10⁻⁶', effect: 'Minor, no impact.', color: 'var(--g0)' },
  { cls: 'A', name: 'Ambient', flux: '< 10⁻⁷', effect: 'Quiet Sun.', color: 'var(--g0)' },
];

const CME_SPEEDS = [
  { label: 'Slow', range: '< 500 km/s', eta: '3 to 4 days to Earth', color: 'var(--g1)' },
  { label: 'Moderate', range: '500 to 1,000 km/s', eta: '2 to 3 days', color: 'var(--g2)' },
  { label: 'Fast', range: '1,000 to 2,000 km/s', eta: '1 to 2 days', color: 'var(--g3)' },
  { label: 'Extreme', range: '> 2,000 km/s', eta: 'Under 24 hours', color: 'var(--g5)' },
];

const G_SCALE = [
  { g: 'G5', kp: '9', name: 'Extreme', effect: 'Grid collapse possible, HF radio out for days, aurora down to ~40° latitude.', color: 'var(--g5)' },
  { g: 'G4', kp: '8', name: 'Severe', effect: 'Widespread voltage problems, satellite charging, aurora to ~45°.', color: 'var(--g4)' },
  { g: 'G3', kp: '7', name: 'Strong', effect: 'Voltage corrections, GPS glitches, aurora to ~50°.', color: 'var(--g3)' },
  { g: 'G2', kp: '6', name: 'Moderate', effect: 'High-latitude grid alarms, aurora to ~55°.', color: 'var(--g2)' },
  { g: 'G1', kp: '5', name: 'Minor', effect: 'Weak grid fluctuations, aurora at high latitudes.', color: 'var(--g1)' },
  { g: 'G0', kp: '0–4', name: 'Quiet', effect: 'Normal conditions.', color: 'var(--g0)' },
];

const ORBITS = [
  { name: 'LEO', alt: '160 to 2,000 km', who: 'ISS, Starlink, weather and Earth-observation satellites. One lap in about 90 minutes.' },
  { name: 'MEO', alt: '2,000 to 35,786 km', who: 'Navigation: GPS (~20,200 km) and Galileo (~23,200 km). One lap in about 12 to 14 hours.' },
  { name: 'GEO', alt: '35,786 km', who: 'Above the equator, one lap per day, so they look fixed in the sky. TV, weather, comms.' },
];

const SOURCES: { area: string; href: string; source: string; url: string; refresh: string }[] = [
  { area: 'Sun events (flares, CMEs, storms)', href: '/', source: 'NASA DONKI', url: 'https://kauai.ccmc.gsfc.nasa.gov/DONKI/', refresh: '5 min, last 30 days' },
  { area: 'Space weather (Kp, scales, solar wind, aurora)', href: '/space-weather', source: 'NOAA SWPC', url: 'https://www.swpc.noaa.gov/', refresh: '2 to 15 min' },
  { area: 'ISS position and track', href: '/iss', source: 'wheretheiss.at', url: 'https://wheretheiss.at/', refresh: '5 s' },
  { area: 'Near-Earth asteroids', href: '/asteroids', source: 'NASA NeoWs', url: 'https://api.nasa.gov/', refresh: '1 h' },
  { area: 'Satellite orbits', href: '/satellites', source: 'CelesTrak', url: 'https://celestrak.org/', refresh: 'Orbits 2 h, positions live' },
  { area: 'Earthquakes', href: '/world', source: 'USGS', url: 'https://earthquake.usgs.gov/', refresh: '5 min' },
  { area: 'Natural events', href: '/world', source: 'NASA EONET', url: 'https://eonet.gsfc.nasa.gov/', refresh: '30 min' },
  { area: 'Disaster alerts', href: '/world', source: 'GDACS', url: 'https://www.gdacs.org/', refresh: '15 min' },
  { area: 'World headlines', href: '/world', source: 'GDELT', url: 'https://www.gdeltproject.org/', refresh: '15 min' },
  { area: 'Cloud and app status', href: '/outages', source: 'Official status pages (AWS, Azure, GCP, Statuspage)', url: 'https://www.atlassian.com/software/statuspage', refresh: '3 min' },
  { area: 'Exploited vulnerabilities', href: '/outages', source: 'CISA KEV', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', refresh: '1 h' },
  { area: 'Internet outages by country', href: '/outages', source: 'IODA (Georgia Tech)', url: 'https://ioda.inetintel.cc.gatech.edu/', refresh: '10 min' },
];

export default function GuidePage() {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <TopNav />
      <main className="mx-auto max-w-[1240px] space-y-8 px-4 py-10 sm:px-6">
        <header className="max-w-[820px]">
          <p className="text-[15px] font-semibold text-[var(--sun-yellow)]">Learn</p>
          <h1 className="mt-2 text-[clamp(32px,4.5vw,48px)] font-extrabold leading-[1.05]">
            Everything on Sun Reader, explained in 10 minutes
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-[var(--text-soft)]">
            From a flare on the Sun to a cloud outage on Earth: what each number means, why it matters and where it
            comes from. Every section links to its live page.
          </p>
        </header>

        <nav aria-label="On this page" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOC.map(({ group, tone, items }) => (
            <div key={group} className={`${tone === 'orbit' ? 'panel-orbit' : 'panel'} p-4`}>
              <p className="text-[13px] font-semibold uppercase tracking-wide" style={{ color: accent(tone) }}>
                {group}
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {items.map(({ id, label }) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--line)] px-3 text-[14px] text-[var(--foreground)] hover:border-[var(--sun-orange)]"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* ── The Sun ─────────────────────────────────────── */}
        <Section id="space-weather" icon={Sun} kicker="Space weather" title="The Sun sets the weather all the way to Earth" href="/space-weather">
          <p>
            Space weather is the state of the space around Earth, driven by the Sun. The Sun constantly blows a stream
            of charged particles, the solar wind. When it gets active it also fires flares (light) and coronal mass
            ejections (matter). Both can reach Earth.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Fact label="Flare light reaches Earth in" value="8 min" hint="Nothing travels faster: no warning." />
            <Fact label="Solar particles in" value="~30 min" hint="High-energy protons, radiation storms." />
            <Fact label="A CME in" value="1 to 4 days" hint="Enough time to forecast a storm." />
          </div>
          <p>
            What it can affect: GPS accuracy, HF radio, satellites, power grids, astronauts and flights on polar routes.
            NOAA sums it up with three scales from 1 to 5: <strong className="text-[var(--foreground)]">R</strong> for
            radio blackouts (from flares), <strong className="text-[var(--foreground)]">S</strong> for radiation storms
            (from particles) and <strong className="text-[var(--foreground)]">G</strong> for geomagnetic storms (from
            CMEs and fast wind).
          </p>
        </Section>

        <Section id="flares" icon={Flame} kicker="Solar flares" title="A flare is graded by its X-ray brightness, A to X" href="/">
          <p>
            A flare is a sudden burst of light when tangled magnetic fields above a sunspot snap. GOES satellites
            measure its X-rays (1 to 8 Å). Each letter is 10 times stronger than the one before.
          </p>
          <ul className="space-y-2">
            {FLARES.map((f) => (
              <li key={f.cls} className="flex items-center gap-4 rounded-[14px] bg-[var(--card)] p-3">
                <span
                  className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[18px] font-extrabold text-[#1a0703]"
                  style={{ background: f.color }}
                >
                  {f.cls}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--foreground)]">
                    {f.cls}-class · {f.name} <span className="ml-1 text-[13px] font-normal text-[var(--text-muted)]">{f.flux}</span>
                  </p>
                  <p className="text-[14px]">{f.effect}</p>
                </div>
              </li>
            ))}
          </ul>
          <Callout title="Reading the number">
            The number is a multiplier inside the class: an X2.0 is twice an X1.0, and an M5.0 is half an X1.0.
          </Callout>
        </Section>

        <Section id="cme" icon={Rocket} kicker="Coronal mass ejections" title="A CME is a cloud of plasma, and speed decides when it lands" href="/">
          <p>
            A CME throws billions of tonnes of magnetised plasma into space. If it is aimed at Earth, it can trigger a
            geomagnetic storm when it hits.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CME_SPEEDS.map((s) => (
              <div key={s.label} className="rounded-[14px] border-t-4 bg-[var(--card)] p-4" style={{ borderColor: s.color }}>
                <p className="font-display text-[17px] font-extrabold" style={{ color: s.color }}>{s.label}</p>
                <p className="mt-1 text-[14px] text-[var(--foreground)]">{s.range}</p>
                <p className="text-[13px]">{s.eta}</p>
              </div>
            ))}
          </div>
          <dl className="grid gap-3 sm:grid-cols-3">
            {[
              ['Half angle', 'How wide the cloud is. Wider means a better chance of hitting Earth.'],
              ['Source location', 'Where it left the Sun, e.g. S14W90 = 14° south, 90° west. Near the centre of the disk means Earth-facing.'],
              ['Time at 21.5 Rs', 'When it crossed 21.5 solar radii, the starting point of arrival models.'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-[14px] bg-[var(--card)] p-4">
                <dt className="font-semibold text-[var(--sun-yellow)]">{t}</dt>
                <dd className="mt-1 text-[14px]">{d}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="storms" icon={CloudLightning} kicker="Geomagnetic storms" title="Kp 5 or more means a storm, and auroras come further south" href="/space-weather">
          <p>
            The Kp index (0 to 9) measures how much Earth&apos;s magnetic field is shaken, from magnetometers around
            the world every 3 hours. NOAA maps it to the G scale.
          </p>
          <ul className="space-y-2">
            {G_SCALE.map((r) => (
              <li key={r.g} className="grid grid-cols-[56px_1fr] items-center gap-4 rounded-[14px] bg-[var(--card)] p-3 sm:grid-cols-[56px_160px_1fr]">
                <span
                  className="font-display flex h-11 items-center justify-center rounded-full text-[16px] font-extrabold text-[#1a0703]"
                  style={{ background: r.color }}
                >
                  {r.g}
                </span>
                <p className="font-semibold text-[var(--foreground)]">
                  {r.name} <span className="text-[13px] font-normal text-[var(--text-muted)]">Kp {r.kp}</span>
                </p>
                <p className="col-span-2 text-[14px] sm:col-span-1">{r.effect}</p>
              </li>
            ))}
          </ul>
          <Callout title="Aurora tip">
            The aurora oval on the space weather page is NOAA&apos;s OVATION short-term forecast. Around 45 to 50°
            latitude you usually need G3 or more, plus clear, dark skies toward the pole.
          </Callout>
        </Section>

        <Section id="solar-wind" icon={Wind} kicker="Solar wind" title="Watch Bz: south means the door is open" href="/space-weather">
          <p>
            Satellites at the L1 point, 1.5 million km sunward, measure the wind about 15 to 60 minutes before it
            reaches Earth.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Fact label="Speed" value="~400 km/s" hint="Calm. Above 600 km/s, activity is likely." />
            <Fact label="Density" value="~5 p/cm³" hint="Spikes often mark a CME arrival." />
            <Fact label="Bz (magnetic field)" value="< −10 nT" hint="Strongly south for hours: storm fuel." />
          </div>
        </Section>

        {/* ── Near Earth ──────────────────────────────────── */}
        <Section id="iss" icon={Satellite} tone="orbit" kicker="International Space Station" title="The ISS laps the planet every 92 minutes" href="/iss">
          <div className="grid gap-3 sm:grid-cols-4">
            <Fact tone="orbit" label="Altitude" value="~420 km" />
            <Fact tone="orbit" label="Speed" value="27,600 km/h" hint="7.66 km/s" />
            <Fact tone="orbit" label="Orbits per day" value="~15.5" />
            <Fact tone="orbit" label="Inclination" value="51.6°" hint="Flies over 51.6° N to 51.6° S." />
          </div>
          <p>
            The dashed line on the map is its ground track: each lap shifts west by about 23° because Earth turns under
            it. The card under the map says whether the station is in sunlight or in Earth&apos;s shadow; you can only
            spot it from the ground at dawn or dusk, when it is lit and your sky is dark.
          </p>
        </Section>

        <Section id="asteroids" icon={Orbit} tone="orbit" kicker="Near-Earth asteroids" title="Close in space terms is still millions of kilometres" href="/asteroids">
          <p>
            NASA tracks over 38,000 near-Earth objects. The page lists this week&apos;s close approaches, measured in
            lunar distances (LD).
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Fact tone="orbit" label="1 lunar distance" value="384,400 km" hint="Earth to the Moon." />
            <Fact tone="orbit" label="1 astronomical unit" value="149.6 M km" hint="Earth to the Sun, about 389 LD." />
            <Fact tone="orbit" label="Potentially hazardous" value="≥ 140 m" hint="And orbit within 7.5 M km of Earth's." />
          </div>
          <Callout tone="orbit" title="“Hazardous” is a label, not a threat">
            It means the orbit deserves watching over decades. No known asteroid has a significant chance of hitting
            Earth in the next 100 years. Sizes are ranges because they are estimated from brightness.
          </Callout>
        </Section>

        <Section id="satellites" icon={Satellite} tone="orbit" kicker="Satellites" title="Thousands of satellites, three main altitudes" href="/satellites">
          <div className="grid gap-3 md:grid-cols-3">
            {ORBITS.map((o) => (
              <div key={o.name} className="rounded-[14px] bg-[#13232e] p-4">
                <p className="font-display text-[20px] font-extrabold text-[var(--orbit)]">{o.name}</p>
                <p className="text-[14px] text-[var(--foreground)]">{o.alt}</p>
                <p className="mt-1 text-[14px]">{o.who}</p>
              </div>
            ))}
          </div>
          <p>
            CelesTrak publishes each satellite&apos;s orbit as a set of numbers (OMM, the modern TLE). Your browser
            then computes live positions with the SGP4 model, so the globe moves without asking a server. Accuracy is
            around a kilometre on the day the orbit is published and drifts by a few kilometres per day.
          </p>
        </Section>

        {/* ── On Earth ────────────────────────────────────── */}
        <Section id="world" icon={Globe} tone="orbit" kicker="World events" title="One map for earthquakes, disasters and the news" href="/world">
          <div className="grid gap-3 sm:grid-cols-2">
            <Callout tone="orbit" title="Earthquake magnitude">
              Logarithmic: each step is 10 times more shaking and about 32 times more energy. An M7 releases about
              1,000 times the energy of an M5. The page shows M2.5+ from the last 24 hours.
            </Callout>
            <Callout tone="orbit" title="GDACS alert levels">
              <span style={{ color: '#6fcf8e' }}>Green</span> local impact,{' '}
              <span style={{ color: 'var(--sun-orange)' }}>Orange</span> national help likely needed,{' '}
              <span style={{ color: '#ff2d55' }}>Red</span> international help likely needed. Based on the event and the
              population exposed.
            </Callout>
            <Callout tone="orbit" title="Natural events (EONET)">
              NASA&apos;s list of open wildfires, volcanoes, storms, floods and ice events seen from satellites.
            </Callout>
            <Callout tone="orbit" title="Headlines (GDELT)">
              Machine-collected world news. Useful as context, not verified facts: open the source before you share.
            </Callout>
          </div>
        </Section>

        <Section id="outages" icon={ServerCrash} kicker="Outages" title="Is it me, or is the cloud down?" href="/outages">
          <div className="grid gap-3 sm:grid-cols-3">
            <Callout title="Status pages">
              The providers&apos; own words: operational, degraded, partial or major outage. They tend to update late,
              so a quiet page is not proof all is fine.
            </Callout>
            <Callout title="CISA KEV">
              Vulnerabilities that are being exploited right now. If you run the listed product, patch it first.
            </Callout>
            <Callout title="IODA internet outages">
              Countries or networks dropping off the internet, seen through routing (BGP), active probing and
              background traffic. Often power cuts, cable cuts or shutdowns.
            </Callout>
          </div>
        </Section>

        {/* ── Behind the scenes ───────────────────────────── */}
        <Section id="sources" icon={Database} kicker="Data sources" title="Free, public data, refreshed every few minutes">
          <p>
            Every number comes from a public API. Sun Reader caches each source for a few minutes so the providers are
            not overloaded; pages refresh on their own while open.
          </p>
          <div className="overflow-x-auto rounded-[14px] border border-[var(--line)]">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead className="bg-[var(--card)] text-[var(--foreground)]">
                <tr>
                  <th scope="col" className="p-3 font-semibold">What</th>
                  <th scope="col" className="p-3 font-semibold">Source</th>
                  <th scope="col" className="p-3 font-semibold">Refresh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {SOURCES.map((s) => (
                  <tr key={s.area}>
                    <td className="p-3">
                      <Link href={s.href} className="text-[var(--foreground)] hover:text-[var(--sun-orange)]">
                        {s.area}
                      </Link>
                    </td>
                    <td className="p-3">
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline decoration-[var(--line)] underline-offset-4 hover:text-[var(--sun-yellow)]">
                        {s.source}
                      </a>
                    </td>
                    <td className="p-3 tabular-nums">{s.refresh}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Callout title="Building a history">
            Sun Reader keeps a copy of what it reads in a database, so future charts can compare today with past weeks:
            space weather (Kp, solar wind, NOAA scales), NASA DONKI events (flares, CMEs, storms), asteroid approaches,
            Earth events (USGS earthquakes, GDACS alerts, NASA EONET volcanoes, wildfires, floods and storms), cloud
            incidents from the status pages, the full CISA list of exploited vulnerabilities and IODA internet outages.
            A daily job at 06:00 UTC fills it even when nobody visits; it reads overlapping windows (a week of
            earthquakes, the latest resolved incidents) so a missed day leaves no gap, and each event is stored once.
            Raw API snapshots are kept 180 days. ISS positions and news headlines are not stored.
          </Callout>
          <p className="flex items-center gap-2 text-[14px] text-[var(--text-muted)]">
            <Activity size={16} aria-hidden="true" /> If a source is down, its page says so and shows what it could load.
          </p>
        </Section>
      </main>
    </div>
  );
}
