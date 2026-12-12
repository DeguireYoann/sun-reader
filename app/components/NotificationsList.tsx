'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bell, Sun, Flame, CloudLightning, Zap, Radio, AlertCircle, ExternalLink, RefreshCw, Filter } from 'lucide-react';
import { NASANotification, NotificationType } from '../types/nasa';
import { formatEventDate, getNotificationTypeColor, parseNotificationSummary } from '../lib/nasa-api';
import { fetchNotificationsFromAPI } from '../lib/client-api';

const typeIcons: Record<string, React.ReactNode> = {
  CME: <Sun size={18} />,
  FLR: <Flame size={18} />,
  GST: <CloudLightning size={18} />,
  SEP: <Zap size={18} />,
  IPS: <Radio size={18} />,
  report: <AlertCircle size={18} />,
};

const filterOptions: { value: NotificationType; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'CME', label: 'CME' },
  { value: 'FLR', label: 'Solar Flares' },
  { value: 'GST', label: 'Geo Storms' },
  { value: 'SEP', label: 'Particles' },
  { value: 'IPS', label: 'Shocks' },
  { value: 'report', label: 'Reports' },
];

export default function NotificationsList() {
  const [notifications, setNotifications] = useState<NASANotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<NotificationType>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  // Fetch on mount, on filter change and on manual refresh. Stale responses are ignored.
  useEffect(() => {
    let cancelled = false;
    fetchNotificationsFromAPI(10, filter)
      .then((data) => {
        if (cancelled) return;
        // Most recent first
        const sorted = [...data].sort(
          (x, y) => new Date(y.messageIssueTime).getTime() - new Date(x.messageIssueTime).getTime()
        );
        setNotifications(sorted);
      })
      .catch((error) => console.error('Failed to load notifications:', error))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filter, reloadKey]);

  const loadNotifications = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Bell className="text-[var(--neon-blue)]" size={24} />
          <h3 className="text-xl font-bold">NASA Notifications</h3>
          <span className="px-2 py-0.5 text-xs font-bold bg-red-600 text-white rounded">
            NASA
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Filter */}
          <div className="flex items-center gap-2 glass-card px-3 py-2">
            <Filter size={16} className="text-gray-400" />
            <select
              value={filter}
              onChange={(e) => {
                setLoading(true);
                setFilter(e.target.value as NotificationType);
              }}
              className="bg-transparent text-sm focus:outline-none cursor-pointer"
            >
              {filterOptions.map((option) => (
                <option key={option.value} value={option.value} className="bg-[var(--background)]">
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Refresh Button */}
          <button
            onClick={loadNotifications}
            disabled={loading}
            className="p-2 glass-card hover:bg-white/10 transition-colors disabled:opacity-50"
            aria-label="Refresh notifications"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Info */}
      <p className="text-sm text-gray-400">
        Showing notifications from the last 10 days ({notifications.length} total)
      </p>

      {/* Loading State */}
      {loading && notifications.length === 0 && (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <RefreshCw size={32} className="animate-spin mx-auto mb-4 text-[var(--neon-blue)]" />
            <p className="text-gray-400">Loading notifications...</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && notifications.length === 0 && (
        <div className="glass-card p-8 text-center">
          <Bell size={48} className="mx-auto mb-4 text-gray-500" />
          <p className="text-gray-400">No notifications found for this filter</p>
        </div>
      )}

      {/* Notifications List */}
      <div className="space-y-3">
        {notifications.map((notification) => {
          const typeColor = getNotificationTypeColor(notification.messageType);
          const icon = typeIcons[notification.messageType] || <Bell size={18} />;
          const isExpanded = expandedId === notification.messageID;

          return (
            <div
              key={notification.messageID}
              className="glass-card overflow-hidden transition-all duration-300"
              style={{ borderLeft: `4px solid ${typeColor}` }}
            >
              {/* Header - Always visible */}
              <div
                className="p-4 cursor-pointer hover:bg-white/5 transition-colors"
                onClick={() => toggleExpand(notification.messageID)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div
                      className="p-2 rounded-lg mt-0.5"
                      style={{ backgroundColor: `${typeColor}20` }}
                    >
                      <span style={{ color: typeColor }}>{icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="text-sm font-bold uppercase tracking-wide"
                          style={{ color: typeColor }}
                        >
                          {notification.messageType}
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded">
                          NASA
                        </span>
                      </div>
                      <p className="text-sm text-gray-300 line-clamp-2">
                        {parseNotificationSummary(notification.messageBody)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatEventDate(notification.messageIssueTime)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {notification.messageURL && (
                      <a
                        href={notification.messageURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                        style={{ color: typeColor }}
                      >
                        <ExternalLink size={16} />
                      </a>
                    )}
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 12 12"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="text-gray-400"
                      >
                        <path
                          d="M2 4L6 8L10 4"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-white/10">
                  <div className="pt-4">
                    <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                      Full Message
                    </h4>
                    <div className="bg-black/30 rounded-lg p-4 max-h-64 overflow-y-auto">
                      <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed">
                        {notification.messageBody}
                      </pre>
                    </div>
                    {notification.messageURL && (
                      <a
                        href={notification.messageURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-lg transition-colors text-sm font-medium"
                        style={{
                          backgroundColor: `${typeColor}20`,
                          color: typeColor,
                        }}
                      >
                        <ExternalLink size={14} />
                        View on NASA DONKI
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
