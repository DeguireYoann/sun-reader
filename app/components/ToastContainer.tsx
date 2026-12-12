'use client';

import { useState, useEffect } from 'react';
import { X, Bell, Sun, Flame, CloudLightning, Zap, Radio, AlertCircle } from 'lucide-react';
import { NASANotification } from '../types/nasa';
import { formatEventDate, getNotificationTypeColor, parseNotificationSummary } from '../lib/nasa-api';
import { fetchNotificationsFromAPI } from '../lib/client-api';
import { filterUnseen, markSeen } from '../lib/seen-notifications';

interface Toast {
  id: string;
  notification: NASANotification;
  visible: boolean;
}

const typeIcons: Record<string, React.ReactNode> = {
  CME: <Sun size={16} />,
  FLR: <Flame size={16} />,
  GST: <CloudLightning size={16} />,
  SEP: <Zap size={16} />,
  IPS: <Radio size={16} />,
  report: <AlertCircle size={16} />,
};

export default function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch once per visit. Toasts only appear for notifications the user hasn't seen yet,
  // and they count as seen as soon as they're shown: no need to close them every visit.
  useEffect(() => {
    let cancelled = false;
    const loadNotifications = async () => {
      try {
        const notifications = await fetchNotificationsFromAPI(10, 'all');
        if (cancelled) return;

        const unseen = filterUnseen(notifications).sort(
          (a, b) => new Date(b.messageIssueTime).getTime() - new Date(a.messageIssueTime).getTime()
        );
        const shown = unseen.slice(0, 3); // Limit to 3 most recent

        // Everything fetched this visit is now "seen", including the unseen ones we didn't toast
        // (they stay available in the Notifications section).
        markSeen(notifications);

        setToasts(shown.map((notification) => ({
          id: notification.messageID,
          notification,
          visible: true,
        })));
      } catch (error) {
        console.error('Failed to load notifications:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadNotifications();
    return () => {
      cancelled = true;
    };
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) =>
      prev.map((toast) =>
        toast.id === id ? { ...toast, visible: false } : toast
      )
    );

    // Remove from DOM after animation
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 300);
  };

  const dismissAllToasts = () => {
    setToasts((prev) => prev.map((toast) => ({ ...toast, visible: false })));
    setTimeout(() => {
      setToasts([]);
    }, 300);
  };

  const visibleToasts = toasts.filter((t) => t.visible);

  if (loading || visibleToasts.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-20 right-4 left-4 md:left-auto md:right-4 md:w-96 z-50 space-y-2 max-h-[70vh] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between glass-card px-3 py-2 mb-2">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-[var(--neon-pink)]" />
          <span className="text-sm font-medium">
            {visibleToasts.length} Notification{visibleToasts.length > 1 ? 's' : ''}
          </span>
        </div>
        <button
          onClick={dismissAllToasts}
          className="text-xs text-gray-400 hover:text-white transition-colors px-2 py-1 rounded hover:bg-white/10"
        >
          Dismiss All
        </button>
      </div>

      {/* Toasts */}
      {visibleToasts.map((toast) => {
        const { notification } = toast;
        const typeColor = getNotificationTypeColor(notification.messageType);
        const icon = typeIcons[notification.messageType] || <Bell size={16} />;

        return (
          <div
            key={toast.id}
            className={`
              glass-card p-4 transform transition-all duration-300 ease-out
              ${toast.visible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
              hover:scale-[1.02] cursor-pointer group
            `}
            style={{
              borderLeft: `3px solid ${typeColor}`,
            }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div
                  className="p-1.5 rounded-md"
                  style={{ backgroundColor: `${typeColor}20` }}
                >
                  <span style={{ color: typeColor }}>{icon}</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xs font-bold uppercase tracking-wide"
                      style={{ color: typeColor }}
                    >
                      {notification.messageType}
                    </span>
                    {/* NASA Badge */}
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded tracking-wider">
                      NASA
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">
                    {formatEventDate(notification.messageIssueTime)}
                  </p>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  dismissToast(toast.id);
                }}
                className="p-1 rounded-full hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <p className="text-sm text-gray-300 line-clamp-2">
              {parseNotificationSummary(notification.messageBody)}
            </p>

            {/* Link */}
            {notification.messageURL && (
              <a
                href={notification.messageURL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-block mt-2 text-xs hover:underline transition-colors"
                style={{ color: typeColor }}
              >
                View Details
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}
