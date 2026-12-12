import SolarWaves from './SolarWaves';

interface HeroBannerProps {
  eventCount?: {
    cme: number;
    flares: number;
    storms: number;
  };
}

function headline(c?: HeroBannerProps['eventCount']) {
  if (!c) return 'Watching the Sun, live';
  if (c.storms > 0) return 'The Sun has been restless this month';
  if (c.flares + c.cme > 20) return 'A busy month on the Sun';
  return 'A calm month on the Sun';
}

export default function HeroBanner({ eventCount }: HeroBannerProps) {
  return (
    <section className="relative overflow-hidden">
      <SolarWaves className="pointer-events-none absolute right-[-200px] top-[-90px] w-[440px] max-w-none opacity-40 md:right-[-120px] md:top-1/2 md:w-[760px] md:-translate-y-1/2 md:opacity-100 lg:right-0" />
      <div className="relative mx-auto flex min-h-[460px] max-w-[1240px] flex-col justify-center gap-5 px-4 py-14 sm:px-6">
        <p className="text-[15px] font-semibold text-[var(--sun-yellow)]">Solar activity · last 30 days · NASA DONKI</p>
        <h1 className="max-w-[600px] text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.05]">{headline(eventCount)}</h1>
        <p className="max-w-[520px] text-[17px] leading-relaxed text-[var(--text-soft)]">
          Flares, coronal mass ejections and geomagnetic storms, refreshed every 5 minutes from NASA.
        </p>
      </div>
      <div className="relative mx-auto grid max-w-[1240px] grid-cols-1 gap-4 px-4 pb-6 sm:grid-cols-3 sm:px-6">
        {[
          { label: 'Coronal mass ejections', value: eventCount?.cme },
          { label: 'Solar flares', value: eventCount?.flares },
          { label: 'Geomagnetic storms', value: eventCount?.storms },
        ].map((s) => (
          <div key={s.label} className="rounded-[18px] bg-[var(--card)] p-5">
            <div className="text-sm text-[var(--text-soft)]">{s.label}</div>
            <div className="font-display text-[44px] font-extrabold leading-tight">{s.value ?? '–'}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
