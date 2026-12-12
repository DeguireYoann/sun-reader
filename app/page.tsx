'use client';

import { useState, useCallback } from 'react';
import TopNav from './components/TopNav';
import HeroBanner from './components/HeroBanner';
import Dashboard from './components/Dashboard';
import ToastContainer from './components/ToastContainer';
import EventDetailDrawer from './components/EventDetailDrawer';
import { SolarData, CMEEvent, SolarFlare, GeomagneticStorm } from './types/nasa';

type EventType = 'cme' | 'flare' | 'storm';

const SECTIONS = [
  { id: 'dashboard', label: 'Overview' },
  { id: 'cme', label: 'CMEs' },
  { id: 'flares', label: 'Flares' },
  { id: 'storms', label: 'Storms' },
  { id: 'notifications', label: 'Notifications' },
] as const;

export default function Home() {
  const [activeSection, setActiveSection] = useState<string>('dashboard');
  const [eventCount, setEventCount] = useState<{
    cme: number;
    flares: number;
    storms: number;
  } | undefined>(undefined);
  const [selectedEvent, setSelectedEvent] = useState<{
    event: CMEEvent | SolarFlare | GeomagneticStorm;
    type: EventType;
  } | null>(null);

  const handleEventSelect = useCallback((event: CMEEvent | SolarFlare | GeomagneticStorm, type: EventType) => {
    setSelectedEvent({ event, type });
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedEvent(null);
  }, []);

  const handleDataLoad = useCallback((data: SolarData) => {
    setEventCount({
      cme: data.cme.length,
      flares: data.flares.length,
      storms: data.storms.length,
    });
  }, []);

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Toast Notifications */}
      <ToastContainer />

      <TopNav />

      <main>
        {activeSection === 'dashboard' && <HeroBanner eventCount={eventCount} />}

        <div className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-6">
          <div role="tablist" aria-label="Solar data" className="flex flex-wrap gap-2">
            {SECTIONS.map((s) => {
              const active = s.id === activeSection;
              return (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSection(s.id)}
                  className={`min-h-[44px] rounded-full px-5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--sun-orange)] text-[#1a0703]'
                      : 'border border-[var(--line)] text-[var(--foreground)] hover:border-[var(--sun-orange)]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <Dashboard activeSection={activeSection} onDataLoad={handleDataLoad} onEventSelect={handleEventSelect} />
      </main>

      {/* Event Detail Drawer */}
      <EventDetailDrawer
        event={selectedEvent?.event ?? null}
        eventType={selectedEvent?.type ?? null}
        isOpen={selectedEvent !== null}
        onClose={handleCloseDrawer}
      />
    </div>
  );
}
