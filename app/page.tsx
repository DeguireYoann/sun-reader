'use client';

import { useState, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Clock from './components/Clock';
import HeroBanner from './components/HeroBanner';
import Dashboard from './components/Dashboard';
import ToastContainer from './components/ToastContainer';
import { SolarData } from './types/nasa';

export default function Home() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [eventCount, setEventCount] = useState<{
    cme: number;
    flares: number;
    storms: number;
  } | undefined>(undefined);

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

      {/* Sidebar */}
      <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} />

      {/* Main Content */}
      <main className="md:ml-64">
        {/* Top Bar with Clock */}
        <header className="fixed top-0 right-0 left-0 md:left-64 z-30 p-4 flex justify-end">
          <Clock />
        </header>

        {/* Hero Banner - Only on Dashboard */}
        {activeSection === 'dashboard' && (
          <HeroBanner eventCount={eventCount} />
        )}

        {/* Spacer for non-dashboard sections */}
        {activeSection !== 'dashboard' && <div className="h-20" />}

        {/* Dashboard Content */}
        <Dashboard activeSection={activeSection} onDataLoad={handleDataLoad} />
      </main>
    </div>
  );
}
