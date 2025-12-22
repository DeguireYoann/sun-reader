'use client';

import dynamic from 'next/dynamic';

const Sun3D = dynamic(() => import('./Sun3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-32 h-32 rounded-full bg-gradient-to-r from-[var(--sun-orange)] to-[var(--sun-yellow)] animate-pulse glow-sun" />
    </div>
  ),
});

interface HeroBannerProps {
  eventCount?: {
    cme: number;
    flares: number;
    storms: number;
  };
}

export default function HeroBanner({ eventCount }: HeroBannerProps) {
  return (
    <section className="relative w-full h-[60vh] min-h-[400px] max-h-[600px] overflow-hidden">
      {/* Liquid Blobs Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="liquid-blob liquid-blob-1" />
        <div className="liquid-blob liquid-blob-2" />
        <div className="liquid-blob liquid-blob-3" />
      </div>

      {/* 3D Sun */}
      <div className="absolute inset-0 z-10">
        <Sun3D />
      </div>

      {/* Content Overlay */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-end pb-8 pointer-events-none">
        {/* Title */}
        <div className="text-center mb-6">
          <h2 className="text-5xl md:text-7xl font-bold tracking-wider">
            <span className="bg-gradient-to-r from-[var(--sun-orange)] via-[var(--sun-yellow)] to-[var(--neon-pink)] bg-clip-text text-transparent">
              SUN
            </span>
            <span className="text-white/90 ml-4">READER</span>
          </h2>
          <p className="text-gray-400 mt-2 text-sm md:text-base">
            Real-time Solar Activity Monitoring
          </p>
        </div>

        {/* Quick Stats */}
        {eventCount && (
          <div className="flex gap-4 md:gap-8 pointer-events-auto">
            <div className="glass-card px-4 py-2 text-center">
              <div className="text-2xl md:text-3xl font-bold text-[var(--neon-pink)]">
                {eventCount.cme}
              </div>
              <div className="text-xs text-gray-400">CME Events</div>
            </div>
            <div className="glass-card px-4 py-2 text-center">
              <div className="text-2xl md:text-3xl font-bold text-[var(--sun-orange)]">
                {eventCount.flares}
              </div>
              <div className="text-xs text-gray-400">Solar Flares</div>
            </div>
            <div className="glass-card px-4 py-2 text-center">
              <div className="text-2xl md:text-3xl font-bold text-[var(--neon-violet)]">
                {eventCount.storms}
              </div>
              <div className="text-xs text-gray-400">Geo Storms</div>
            </div>
          </div>
        )}
      </div>

      {/* Gradient Overlay Bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[var(--background)] to-transparent z-15" />
    </section>
  );
}
