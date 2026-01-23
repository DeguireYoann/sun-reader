// LocalStorage utilities for dismissed notifications

const STORAGE_KEY = 'sun-reader-dismissed-notifications';
const MAX_STORED_IDS = 100;

export function getDismissedNotifications(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return [];
    }
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Error reading dismissed notifications from localStorage:', error);
    return [];
  }
}

export function dismissNotification(id: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const dismissed = getDismissedNotifications();

    // Don't add duplicates
    if (dismissed.includes(id)) {
      return;
    }

    // Add the new ID
    dismissed.push(id);

    // Keep only the most recent MAX_STORED_IDS to prevent infinite growth
    const trimmed = dismissed.slice(-MAX_STORED_IDS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Error saving dismissed notification to localStorage:', error);
  }
}

export function dismissNotifications(ids: string[]): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const dismissed = getDismissedNotifications();
    const uniqueIds = new Set([...dismissed, ...ids]);
    const combined = Array.from(uniqueIds);

    // Keep only the most recent MAX_STORED_IDS
    const trimmed = combined.slice(-MAX_STORED_IDS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Error saving dismissed notifications to localStorage:', error);
  }
}

export function isNotificationDismissed(id: string): boolean {
  const dismissed = getDismissedNotifications();
  return dismissed.includes(id);
}

export function filterDismissedNotifications<T extends { messageID: string }>(
  notifications: T[]
): T[] {
  const dismissed = getDismissedNotifications();
  return notifications.filter((n) => !dismissed.includes(n.messageID));
}
