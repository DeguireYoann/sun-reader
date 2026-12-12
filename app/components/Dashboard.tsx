'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { RefreshCw, Sun, Flame, CloudLightning, AlertTriangle } from 'lucide-react';
import { SolarData, CMEEvent, SolarFlare, GeomagneticStorm } from '../types/nasa';
import { fetchSolarDataFromAPI } from '../lib/client-api';
import SolarDataCard from './SolarDataCard';
import NotificationsList from './NotificationsList';

// Sort functions - most recent first
const sortCME = (events: CMEEvent[]) =>
  [...events].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

const sortFlares = (events: SolarFlare[]) =>
  [...events].sort((a, b) => new Date(b.peakTime).getTime() - new Date(a.peakTime).getTime());

const sortStorms = (events: GeomagneticStorm[]) =>
  [...events].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

type EventType = 'cme' | 'flare' | 'storm';

interface DashboardProps {
  activeSection: string;
  onDataLoad?: (data: SolarData) => void;
  onEventSelect?: (event: CMEEvent | SolarFlare | GeomagneticStorm, type: EventType) => void;
}

const AUTO_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

export default function Dashboard({ activeSection, onDataLoad, onEventSelect }: DashboardProps) {
  const [data, setData] = useState<SolarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  // Initial load, manual refresh and silent background refresh. Stale responses are ignored.
  useEffect(() => {
    let cancelled = false;

    const run = () =>
      fetchSolarDataFromAPI()
        .then((solarData) => {
          if (cancelled) return;
          setData(solarData);
          setError(null);
          setLastUpdated(new Date());
          onDataLoad?.(solarData);
        })
        .catch((err) => {
          if (cancelled) return;
          setError('Failed to fetch solar data. Please try again.');
          console.error(err);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });

    void run();
    const interval = setInterval(run, AUTO_REFRESH_INTERVAL);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [onDataLoad, reloadKey]);

  const loadData = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  // Sorted data - most recent first
  const sortedCME = useMemo(() => (data ? sortCME(data.cme) : []), [data]);
  const sortedFlares = useMemo(() => (data ? sortFlares(data.flares) : []), [data]);
  const sortedStorms = useMemo(() => (data ? sortStorms(data.storms) : []), [data]);

  const renderLastUpdated = () => {
    if (!lastUpdated) return null;

    return (
      <span className="text-xs text-gray-500">
        Last updated: {lastUpdated.toLocaleTimeString()}
      </span>
    );
  };

  const renderSectionContent = () => {
    // Notifications page doesn't depend on solar data
    if (activeSection === 'notifications') {
      return <NotificationsList />;
    }

    if (loading && !data) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <RefreshCw size={32} className="animate-spin mx-auto mb-4 text-[var(--neon-pink)]" />
            <p className="text-gray-400">Loading solar data...</p>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center glass-card p-6">
            <AlertTriangle size={32} className="mx-auto mb-4 text-[var(--sun-orange)]" />
            <p className="text-gray-400 mb-4">{error}</p>
            <button
              onClick={loadData}
              className="px-4 py-2 bg-gradient-to-r from-[var(--neon-pink)] to-[var(--neon-violet)] rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    if (!data) return null;

    switch (activeSection) {
      case 'cme':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Sun className="text-[var(--neon-pink)]" size={24} />
              <h3 className="text-xl font-bold">Coronal Mass Ejections</h3>
              <span className="text-sm text-gray-400">({sortedCME.length} events)</span>
            </div>
            {sortedCME.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No CME events in the last 30 days</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {sortedCME.slice(0, 12).map((event) => (
                  <SolarDataCard key={event.activityID} type="cme" event={event} onClick={onEventSelect} />
                ))}
              </div>
            )}
          </div>
        );

      case 'flares':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Flame className="text-[var(--sun-orange)]" size={24} />
              <h3 className="text-xl font-bold">Solar Flares</h3>
              <span className="text-sm text-gray-400">({sortedFlares.length} events)</span>
            </div>
            {sortedFlares.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No solar flares in the last 30 days</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {sortedFlares.slice(0, 12).map((event) => (
                  <SolarDataCard key={event.flrID} type="flare" event={event} onClick={onEventSelect} />
                ))}
              </div>
            )}
          </div>
        );

      case 'storms':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <CloudLightning className="text-[var(--neon-violet)]" size={24} />
              <h3 className="text-xl font-bold">Geomagnetic Storms</h3>
              <span className="text-sm text-gray-400">({sortedStorms.length} events)</span>
            </div>
            {sortedStorms.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No geomagnetic storms in the last 30 days</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {sortedStorms.slice(0, 12).map((event) => (
                  <SolarDataCard key={event.gstID} type="storm" event={event} onClick={onEventSelect} />
                ))}
              </div>
            )}
          </div>
        );

      default: // dashboard
        return (
          <div className="space-y-8">
            {/* Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="glass-card p-6 text-center">
                <Sun className="mx-auto mb-2 text-[var(--neon-pink)]" size={32} />
                <div className="text-3xl font-bold">{sortedCME.length}</div>
                <div className="text-sm text-gray-400">CME Events</div>
              </div>
              <div className="glass-card p-6 text-center">
                <Flame className="mx-auto mb-2 text-[var(--sun-orange)]" size={32} />
                <div className="text-3xl font-bold">{sortedFlares.length}</div>
                <div className="text-sm text-gray-400">Solar Flares</div>
              </div>
              <div className="glass-card p-6 text-center">
                <CloudLightning className="mx-auto mb-2 text-[var(--neon-violet)]" size={32} />
                <div className="text-3xl font-bold">{sortedStorms.length}</div>
                <div className="text-sm text-gray-400">Geo Storms</div>
              </div>
            </div>

            {/* Recent Events */}
            <div>
              <h3 className="text-xl font-bold mb-4">Recent Events</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {sortedCME.slice(0, 2).map((event) => (
                  <SolarDataCard key={event.activityID} type="cme" event={event} onClick={onEventSelect} />
                ))}
                {sortedFlares.slice(0, 2).map((event) => (
                  <SolarDataCard key={event.flrID} type="flare" event={event} onClick={onEventSelect} />
                ))}
                {sortedStorms.slice(0, 2).map((event) => (
                  <SolarDataCard key={event.gstID} type="storm" event={event} onClick={onEventSelect} />
                ))}
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold capitalize">
          {activeSection === 'dashboard' ? 'Dashboard' : activeSection.replace('_', ' ')}
        </h2>
        <div className="flex items-center gap-4">
          {renderLastUpdated()}
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 glass-card hover:bg-white/10 transition-colors disabled:opacity-50"
            aria-label="Refresh data"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Content */}
      {renderSectionContent()}
    </div>
  );
}
