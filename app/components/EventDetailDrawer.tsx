'use client';

import { useEffect, useCallback } from 'react';
import { X, Sun, Flame, CloudLightning, MapPin, Clock, Activity, Zap, Link2 } from 'lucide-react';
import { CMEEvent, SolarFlare, GeomagneticStorm } from '../types/nasa';
import { formatEventDate, getFlareClass, getKpIndexLevel } from '../lib/nasa-api';

type EventType = 'cme' | 'flare' | 'storm';

interface EventDetailDrawerProps {
  event: CMEEvent | SolarFlare | GeomagneticStorm | null;
  eventType: EventType | null;
  isOpen: boolean;
  onClose: () => void;
}

const typeConfig = {
  cme: {
    icon: Sun,
    label: 'Coronal Mass Ejection',
    color: 'var(--neon-pink)',
    gradient: 'from-[var(--neon-pink)] to-[var(--neon-violet)]',
  },
  flare: {
    icon: Flame,
    label: 'Solar Flare',
    color: 'var(--sun-orange)',
    gradient: 'from-[var(--sun-orange)] to-[var(--sun-yellow)]',
  },
  storm: {
    icon: CloudLightning,
    label: 'Geomagnetic Storm',
    color: 'var(--neon-violet)',
    gradient: 'from-[var(--neon-violet)] to-[var(--neon-blue)]',
  },
};

function getStatusColor(level: 'low' | 'medium' | 'high' | 'extreme'): string {
  switch (level) {
    case 'extreme':
      return 'bg-[var(--sun-red)] text-white';
    case 'high':
      return 'bg-[var(--sun-orange)] text-white';
    case 'medium':
      return 'bg-[var(--neon-blue)] text-white';
    default:
      return 'bg-[var(--status-active)] text-white';
  }
}

function getSpeedLevel(speed: number): 'low' | 'medium' | 'high' | 'extreme' {
  if (speed >= 2000) return 'extreme';
  if (speed >= 1000) return 'high';
  if (speed >= 500) return 'medium';
  return 'low';
}

function getSpeedLabel(speed: number): string {
  if (speed >= 2000) return 'Extreme';
  if (speed >= 1000) return 'Fast';
  if (speed >= 500) return 'Moderate';
  return 'Slow';
}

function getGScale(kp: number): { level: string; description: string } {
  if (kp >= 9) return { level: 'G5', description: 'Extreme Storm' };
  if (kp >= 8) return { level: 'G4', description: 'Severe Storm' };
  if (kp >= 7) return { level: 'G3', description: 'Strong Storm' };
  if (kp >= 6) return { level: 'G2', description: 'Moderate Storm' };
  if (kp >= 5) return { level: 'G1', description: 'Minor Storm' };
  return { level: 'G0', description: 'No Storm' };
}

function getFlareDescription(classType: string): string {
  if (classType.startsWith('X')) return 'Major flare - Can cause planet-wide radio blackouts and long-lasting radiation storms';
  if (classType.startsWith('M')) return 'Medium flare - Can cause brief radio blackouts at polar regions';
  if (classType.startsWith('C')) return 'Small flare - Few noticeable consequences on Earth';
  if (classType.startsWith('B')) return 'Minor flare - Minimal impact';
  return 'Background level activity';
}

function calculateDuration(begin: string, end?: string): string {
  if (!end) return 'Ongoing';
  const beginDate = new Date(begin);
  const endDate = new Date(end);
  const diffMs = endDate.getTime() - beginDate.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) return `${diffMins} min`;
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return `${hours}h ${mins}m`;
}

export default function EventDetailDrawer({ event, eventType, isOpen, onClose }: EventDetailDrawerProps) {
  const handleEscape = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleEscape]);

  if (!isOpen || !event || !eventType) return null;

  const config = typeConfig[eventType];
  const Icon = config.icon;

  const renderCMEContent = () => {
    const cme = event as CMEEvent;
    const analysis = cme.cmeAnalyses?.[0];
    const speedLevel = analysis ? getSpeedLevel(analysis.speed) : 'low';

    return (
      <>
        {/* ID & Time */}
        <section className="mb-6">
          <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
            <Clock size={14} /> Timeline
          </h3>
          <div className="glass-card p-4 space-y-3">
            <div>
              <p className="text-xs text-gray-400">Activity ID</p>
              <p className="font-mono text-sm">{cme.activityID}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Start Time</p>
              <p className="font-medium">{formatEventDate(cme.startTime)}</p>
            </div>
          </div>
        </section>

        {/* Source Location */}
        {(cme.sourceLocation || cme.activeRegionNum) && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
              <MapPin size={14} /> Source
            </h3>
            <div className="glass-card p-4 grid grid-cols-2 gap-4">
              {cme.sourceLocation && (
                <div>
                  <p className="text-xs text-gray-400">Location</p>
                  <p className="font-mono text-lg">{cme.sourceLocation}</p>
                </div>
              )}
              {cme.activeRegionNum && (
                <div>
                  <p className="text-xs text-gray-400">Active Region</p>
                  <p className="font-mono text-lg">AR{cme.activeRegionNum}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Analysis Data */}
        {analysis && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
              <Activity size={14} /> Analysis Data
            </h3>
            <div className="glass-card p-4 space-y-4">
              {/* Speed with visual bar */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <p className="text-xs text-gray-400">Speed</p>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${getStatusColor(speedLevel)}`}>
                    {getSpeedLabel(analysis.speed)}
                  </span>
                </div>
                <p className="font-bold text-2xl text-[var(--neon-pink)]">{analysis.speed} <span className="text-sm font-normal text-gray-400">km/s</span></p>
                <div className="mt-2 h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[var(--neon-pink)] to-[var(--neon-violet)]"
                    style={{ width: `${Math.min((analysis.speed / 3000) * 100, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>0</span>
                  <span>1000</span>
                  <span>2000</span>
                  <span>3000+</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400">Half Angle</p>
                  <p className="font-bold text-xl">{analysis.halfAngle}<span className="text-gray-400">°</span></p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Type</p>
                  <p className="font-medium">{analysis.type || 'N/A'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400">Latitude</p>
                  <p className="font-mono">{analysis.latitude}°</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Longitude</p>
                  <p className="font-mono">{analysis.longitude}°</p>
                </div>
              </div>

              {analysis.time21_5 && (
                <div>
                  <p className="text-xs text-gray-400">Time at 21.5 Rs</p>
                  <p className="font-mono text-sm">{formatEventDate(analysis.time21_5)}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Instruments */}
        {cme.instruments && cme.instruments.length > 0 && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2">Instruments</h3>
            <div className="flex flex-wrap gap-2">
              {cme.instruments.map((inst, idx) => (
                <span key={idx} className="px-3 py-1 rounded-full bg-white/10 text-sm">
                  {inst.displayName}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Notes */}
        {cme.note && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2">Notes</h3>
            <div className="glass-card p-4">
              <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{cme.note}</p>
            </div>
          </section>
        )}
      </>
    );
  };

  const renderFlareContent = () => {
    const flare = event as SolarFlare;
    const flareLevel = getFlareClass(flare.classType);

    return (
      <>
        {/* Class Badge */}
        <section className="mb-6">
          <div className="glass-card p-6 text-center">
            <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full ${getStatusColor(flareLevel)} text-3xl font-bold mb-3`}>
              {flare.classType}
            </div>
            <p className="text-sm text-gray-400">{getFlareDescription(flare.classType)}</p>
          </div>
        </section>

        {/* Timeline */}
        <section className="mb-6">
          <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
            <Clock size={14} /> Timeline
          </h3>
          <div className="glass-card p-4 space-y-3">
            <div>
              <p className="text-xs text-gray-400">Flare ID</p>
              <p className="font-mono text-sm">{flare.flrID}</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-400">Begin</p>
                <p className="font-medium text-sm">{formatEventDate(flare.beginTime)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Peak</p>
                <p className="font-medium text-sm text-[var(--sun-orange)]">{formatEventDate(flare.peakTime)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">End</p>
                <p className="font-medium text-sm">{flare.endTime ? formatEventDate(flare.endTime) : 'Ongoing'}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-400">Duration</p>
              <p className="font-bold text-xl">{calculateDuration(flare.beginTime, flare.endTime)}</p>
            </div>
          </div>
        </section>

        {/* Source Location */}
        {(flare.sourceLocation || flare.activeRegionNum) && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
              <MapPin size={14} /> Source
            </h3>
            <div className="glass-card p-4 grid grid-cols-2 gap-4">
              {flare.sourceLocation && (
                <div>
                  <p className="text-xs text-gray-400">Location</p>
                  <p className="font-mono text-lg">{flare.sourceLocation}</p>
                </div>
              )}
              {flare.activeRegionNum && (
                <div>
                  <p className="text-xs text-gray-400">Active Region</p>
                  <p className="font-mono text-lg">AR{flare.activeRegionNum}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Class Scale Reference */}
        <section className="mb-6">
          <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
            <Zap size={14} /> Flare Classification
          </h3>
          <div className="glass-card p-4">
            <div className="space-y-2">
              {['X', 'M', 'C', 'B', 'A'].map((cls) => (
                <div
                  key={cls}
                  className={`flex items-center gap-3 p-2 rounded ${flare.classType.startsWith(cls) ? 'bg-white/10' : ''}`}
                >
                  <span className={`w-8 h-8 rounded flex items-center justify-center font-bold text-sm ${
                    cls === 'X' ? 'bg-[var(--sun-red)]' :
                    cls === 'M' ? 'bg-[var(--sun-orange)]' :
                    cls === 'C' ? 'bg-[var(--neon-blue)]' :
                    'bg-gray-600'
                  }`}>{cls}</span>
                  <span className="text-sm text-gray-300">
                    {cls === 'X' ? 'Extreme - Major impact' :
                     cls === 'M' ? 'Medium - Radio blackouts' :
                     cls === 'C' ? 'Common - Minor effects' :
                     cls === 'B' ? 'Background - Minimal' :
                     'A-class - Negligible'}
                  </span>
                  {flare.classType.startsWith(cls) && (
                    <span className="ml-auto text-xs text-[var(--sun-orange)]">Current</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Instruments */}
        {flare.instruments && flare.instruments.length > 0 && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2">Instruments</h3>
            <div className="flex flex-wrap gap-2">
              {flare.instruments.map((inst, idx) => (
                <span key={idx} className="px-3 py-1 rounded-full bg-white/10 text-sm">
                  {inst.displayName}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Notes */}
        {flare.note && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2">Notes</h3>
            <div className="glass-card p-4">
              <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{flare.note}</p>
            </div>
          </section>
        )}
      </>
    );
  };

  const renderStormContent = () => {
    const storm = event as GeomagneticStorm;
    const maxKp = storm.allKpIndex?.reduce((max, curr) => (curr.kpIndex > max ? curr.kpIndex : max), 0) || 0;
    const kpLevel = getKpIndexLevel(maxKp);
    const gScale = getGScale(maxKp);

    return (
      <>
        {/* Storm Level */}
        <section className="mb-6">
          <div className="glass-card p-6 text-center">
            <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full ${getStatusColor(kpLevel)} text-2xl font-bold mb-3`}>
              {gScale.level}
            </div>
            <p className="font-bold text-lg">{gScale.description}</p>
            <p className="text-sm text-gray-400 mt-1">Maximum Kp Index: {maxKp}</p>
          </div>
        </section>

        {/* Timeline */}
        <section className="mb-6">
          <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
            <Clock size={14} /> Timeline
          </h3>
          <div className="glass-card p-4 space-y-3">
            <div>
              <p className="text-xs text-gray-400">Storm ID</p>
              <p className="font-mono text-sm">{storm.gstID}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Start Time</p>
              <p className="font-medium">{formatEventDate(storm.startTime)}</p>
            </div>
          </div>
        </section>

        {/* Kp Index History */}
        {storm.allKpIndex && storm.allKpIndex.length > 0 && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
              <Activity size={14} /> Kp Index Timeline
            </h3>
            <div className="glass-card p-4 space-y-4">
              {/* Visual bar chart */}
              <div className="flex items-end gap-1 h-24">
                {storm.allKpIndex.map((kp, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center">
                    <div
                      className={`w-full rounded-t ${getStatusColor(getKpIndexLevel(kp.kpIndex))}`}
                      style={{ height: `${(kp.kpIndex / 9) * 100}%`, minHeight: '4px' }}
                    />
                    <span className="text-xs mt-1 font-bold">{kp.kpIndex}</span>
                  </div>
                ))}
              </div>

              {/* Detailed list */}
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {storm.allKpIndex.map((kp, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm p-2 rounded bg-white/5">
                    <span className="text-gray-400">{formatEventDate(kp.observedTime)}</span>
                    <div className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${getStatusColor(getKpIndexLevel(kp.kpIndex))}`}>
                        {kp.kpIndex}
                      </span>
                      <span className="text-xs text-gray-500">{kp.source}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* G-Scale Reference */}
        <section className="mb-6">
          <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
            <Zap size={14} /> Geomagnetic Storm Scale
          </h3>
          <div className="glass-card p-4">
            <div className="space-y-2">
              {[
                { g: 'G5', kp: '9', label: 'Extreme', color: 'bg-[var(--sun-red)]' },
                { g: 'G4', kp: '8', label: 'Severe', color: 'bg-[var(--sun-orange)]' },
                { g: 'G3', kp: '7', label: 'Strong', color: 'bg-[var(--sun-yellow)]' },
                { g: 'G2', kp: '5-6', label: 'Moderate', color: 'bg-[var(--neon-blue)]' },
                { g: 'G1', kp: '5', label: 'Minor', color: 'bg-[var(--neon-violet)]' },
              ].map((item) => (
                <div
                  key={item.g}
                  className={`flex items-center gap-3 p-2 rounded ${gScale.level === item.g ? 'bg-white/10' : ''}`}
                >
                  <span className={`w-10 h-8 rounded flex items-center justify-center font-bold text-sm ${item.color}`}>
                    {item.g}
                  </span>
                  <span className="text-sm text-gray-300">{item.label}</span>
                  <span className="text-xs text-gray-500 ml-auto">Kp {item.kp}</span>
                  {gScale.level === item.g && (
                    <span className="text-xs text-[var(--neon-violet)]">Current</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Linked Events */}
        {storm.linkedEvents && storm.linkedEvents.length > 0 && (
          <section className="mb-6">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
              <Link2 size={14} /> Linked Events
            </h3>
            <div className="glass-card p-4">
              <div className="space-y-2">
                {storm.linkedEvents.map((linked, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm">
                    <Sun size={14} className="text-[var(--neon-pink)]" />
                    <span className="font-mono">{linked.activityID}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </>
    );
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 drawer-backdrop"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="fixed top-0 right-0 h-full w-full sm:w-[480px] z-50 drawer-panel overflow-hidden flex flex-col">
        {/* Header */}
        <div className={`p-4 border-b border-white/10 flex items-center gap-3 bg-gradient-to-r ${config.gradient} bg-opacity-20`}>
          <div className="p-2 rounded-lg bg-white/10">
            <Icon size={24} className="text-white" />
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-lg">{config.label}</h2>
            <p className="text-xs text-gray-300">Event Details</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
            aria-label="Close drawer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {eventType === 'cme' && renderCMEContent()}
          {eventType === 'flare' && renderFlareContent()}
          {eventType === 'storm' && renderStormContent()}
        </div>
      </div>
    </>
  );
}
