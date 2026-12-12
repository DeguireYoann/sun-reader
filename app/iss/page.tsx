import type { Metadata } from 'next';
import SpacePageShell from '../components/space/SpacePageShell';
import IssTracker from '../components/space/IssTracker';

export const metadata: Metadata = {
  title: 'ISS Live · Sun Reader',
  description: 'Real-time position and ground track of the International Space Station.',
};

export default function IssPage() {
  return (
    <SpacePageShell
      active="/iss"
      title="The International Space Station, live"
      subtitle="ISS · position every 5 seconds · wheretheiss.at"
    >
      <IssTracker />
      <section className="rounded-[18px] bg-[var(--card)] p-5 sm:p-6 text-[15px] text-gray-300 space-y-2">
        <h2 className="font-sans text-[15px] font-semibold text-[var(--sun-yellow)]">Did you know?</h2>
        <p>
          The ISS circles Earth about every 92 minutes at roughly 28,000 km/h, so its crew sees around 16 sunrises a day.
          Each orbit shifts westward by about 23° because Earth rotates underneath it.
        </p>
      </section>
    </SpacePageShell>
  );
}
