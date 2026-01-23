'use client';

import { Sun, Flame, CloudLightning, ExternalLink } from 'lucide-react';
import { CMEEvent, SolarFlare, GeomagneticStorm } from '../types/nasa';
import { formatEventDate, getFlareClass, getKpIndexLevel } from '../lib/nasa-api';

type EventType = 'cme' | 'flare' | 'storm';

interface SolarDataCardProps {
  type: EventType;
  event: CMEEvent | SolarFlare | GeomagneticStorm;
  onClick?: (event: CMEEvent | SolarFlare | GeomagneticStorm, type: EventType) => void;
}

const typeConfig = {
  cme: {
    icon: Sun,
    label: 'CME Event',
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
      return 'status-danger';
    case 'high':
      return 'status-warning';
    case 'medium':
      return 'bg-[var(--neon-blue)]';
    default:
      return 'status-active';
  }
}

export default function SolarDataCard({ type, event, onClick }: SolarDataCardProps) {
  const config = typeConfig[type];
  const Icon = config.icon;

  const handleClick = () => {
    if (onClick) {
      onClick(event, type);
    }
  };

  const renderContent = () => {
    switch (type) {
      case 'cme': {
        const cme = event as CMEEvent;
        const analysis = cme.cmeAnalyses?.[0];
        return (
          <>
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-xs text-gray-400">Start Time</p>
                <p className="font-medium">{formatEventDate(cme.startTime)}</p>
              </div>
              {cme.sourceLocation && (
                <div className="text-right">
                  <p className="text-xs text-gray-400">Location</p>
                  <p className="font-mono text-sm">{cme.sourceLocation}</p>
                </div>
              )}
            </div>
            {analysis && (
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="glass-card p-2">
                  <p className="text-xs text-gray-400">Speed</p>
                  <p className="font-bold text-[var(--neon-pink)]">{analysis.speed} km/s</p>
                </div>
                <div className="glass-card p-2">
                  <p className="text-xs text-gray-400">Half Angle</p>
                  <p className="font-bold">{analysis.halfAngle}°</p>
                </div>
              </div>
            )}
            {cme.note && (
              <p className="text-xs text-gray-400 mt-2 line-clamp-2">{cme.note}</p>
            )}
          </>
        );
      }

      case 'flare': {
        const flare = event as SolarFlare;
        const flareLevel = getFlareClass(flare.classType);
        return (
          <>
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-xs text-gray-400">Peak Time</p>
                <p className="font-medium">{formatEventDate(flare.peakTime)}</p>
              </div>
              <div className="text-right">
                <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${getStatusColor(flareLevel)}`}>
                  {flare.classType}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-xs text-gray-400">Begin</p>
                <p className="font-mono text-xs">{formatEventDate(flare.beginTime)}</p>
              </div>
              {flare.endTime && (
                <div>
                  <p className="text-xs text-gray-400">End</p>
                  <p className="font-mono text-xs">{formatEventDate(flare.endTime)}</p>
                </div>
              )}
            </div>
            {flare.sourceLocation && (
              <div className="mt-2">
                <p className="text-xs text-gray-400">Source Location</p>
                <p className="font-mono text-sm">{flare.sourceLocation}</p>
              </div>
            )}
          </>
        );
      }

      case 'storm': {
        const storm = event as GeomagneticStorm;
        const maxKp = storm.allKpIndex?.reduce(
          (max, curr) => (curr.kpIndex > max ? curr.kpIndex : max),
          0
        );
        const kpLevel = maxKp ? getKpIndexLevel(maxKp) : 'low';
        return (
          <>
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-xs text-gray-400">Start Time</p>
                <p className="font-medium">{formatEventDate(storm.startTime)}</p>
              </div>
              {maxKp !== undefined && (
                <div className="text-right">
                  <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${getStatusColor(kpLevel)}`}>
                    Kp {maxKp}
                  </div>
                </div>
              )}
            </div>
            {storm.allKpIndex && storm.allKpIndex.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-gray-400">Kp Index History</p>
                <div className="flex gap-1 flex-wrap">
                  {storm.allKpIndex.slice(0, 6).map((kp, idx) => (
                    <div
                      key={idx}
                      className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${getStatusColor(getKpIndexLevel(kp.kpIndex))}`}
                    >
                      {kp.kpIndex}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        );
      }
    }
  };

  return (
    <div
      className="glass-card p-4 transition-all duration-300 hover:scale-[1.02] cursor-pointer group"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/10">
        <div
          className={`p-2 rounded-lg bg-gradient-to-r ${config.gradient} bg-opacity-20`}
        >
          <Icon size={16} className="text-white" />
        </div>
        <span className="text-sm font-medium text-gray-300">{config.label}</span>
        <ExternalLink
          size={14}
          className="ml-auto text-gray-500 group-hover:text-white transition-colors"
        />
      </div>

      {/* Content */}
      {renderContent()}
    </div>
  );
}
