'use client';

import { useState, useEffect } from 'react';
import { Clock as ClockIcon } from 'lucide-react';

export default function Clock() {
  const [time, setTime] = useState<string>('');
  const [date, setDate] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();

      // Convert to Eastern Time
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'America/New_York',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      };

      const dateOptions: Intl.DateTimeFormatOptions = {
        timeZone: 'America/New_York',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      };

      setTime(now.toLocaleTimeString('en-US', options));
      setDate(now.toLocaleDateString('en-US', dateOptions));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="glass-card px-4 py-2 flex items-center gap-3">
      <ClockIcon size={16} className="text-[var(--neon-pink)]" />
      <div className="text-right">
        <div className="text-lg font-mono font-bold tracking-wider">
          {time || '--:--:--'}
        </div>
        <div className="text-xs text-gray-400">
          {date || '---'} <span className="text-[var(--neon-violet)]">EST</span>
        </div>
      </div>
    </div>
  );
}
