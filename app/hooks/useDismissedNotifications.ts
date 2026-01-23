'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  getDismissedNotifications,
  dismissNotification,
  dismissNotifications,
  isNotificationDismissed,
  filterDismissedNotifications,
} from '../lib/dismissed-notifications';

export function useDismissedNotifications() {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  // Load dismissed IDs on mount
  useEffect(() => {
    setDismissedIds(getDismissedNotifications());
  }, []);

  const dismiss = useCallback((id: string) => {
    dismissNotification(id);
    setDismissedIds((prev) => [...prev, id]);
  }, []);

  const dismissAll = useCallback((ids: string[]) => {
    dismissNotifications(ids);
    setDismissedIds((prev) => [...new Set([...prev, ...ids])]);
  }, []);

  const isDismissed = useCallback(
    (id: string) => {
      return dismissedIds.includes(id) || isNotificationDismissed(id);
    },
    [dismissedIds]
  );

  const filterDismissed = useCallback(
    <T extends { messageID: string }>(notifications: T[]): T[] => {
      // Use both state and localStorage to ensure consistency
      const allDismissed = new Set([...dismissedIds, ...getDismissedNotifications()]);
      return notifications.filter((n) => !allDismissed.has(n.messageID));
    },
    [dismissedIds]
  );

  return {
    dismissedIds,
    dismiss,
    dismissAll,
    isDismissed,
    filterDismissed,
  };
}
