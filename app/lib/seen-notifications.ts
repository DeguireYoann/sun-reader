// Remembers which NASA notifications the user has already seen (localStorage),
// so the toasts don't pop up again on every visit.

const STORAGE_KEY = 'sun-reader-seen-notifications';
const LEGACY_KEY = 'sun-reader-dismissed-notifications';
const MAX_STORED_IDS = 200;

interface SeenState {
  /** IDs of notifications already shown or closed. */
  ids: string[];
  /** Issue time (ISO) of the newest notification seen: anything older never toasts again. */
  lastSeenAt: string | null;
}

const EMPTY: SeenState = { ids: [], lastSeenAt: null };

export function readSeenState(): SeenState {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ids: Array.isArray(parsed?.ids) ? parsed.ids.filter((id: unknown) => typeof id === 'string') : [],
        lastSeenAt: typeof parsed?.lastSeenAt === 'string' ? parsed.lastSeenAt : null,
      };
    }
    // Migrate the old "dismissed" list so previously closed toasts stay closed.
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) ?? '[]');
    return { ids: Array.isArray(legacy) ? legacy : [], lastSeenAt: null };
  } catch {
    return EMPTY;
  }
}

function writeSeenState(state: SeenState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ids: state.ids.slice(-MAX_STORED_IDS), lastSeenAt: state.lastSeenAt })
    );
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Storage full or disabled (private mode): toasts just show again next time.
  }
}

function toTime(iso: string | null): number {
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(t) ? -Infinity : t;
}

/** Notifications the user hasn't seen yet: unknown ID and newer than the last one seen. */
export function filterUnseen<T extends { messageID: string; messageIssueTime: string }>(
  notifications: T[],
  state: SeenState = readSeenState()
): T[] {
  const seen = new Set(state.ids);
  const watermark = toTime(state.lastSeenAt);
  return notifications.filter(
    (n) => !seen.has(n.messageID) && toTime(n.messageIssueTime) > watermark
  );
}

/** Marks notifications as seen and moves the "last seen" watermark forward. */
export function markSeen(notifications: { messageID: string; messageIssueTime: string }[]): void {
  if (typeof window === 'undefined' || notifications.length === 0) return;
  const state = readSeenState();
  const ids = Array.from(new Set([...state.ids, ...notifications.map((n) => n.messageID)]));
  let newest = state.lastSeenAt;
  for (const n of notifications) {
    if (toTime(n.messageIssueTime) > toTime(newest)) newest = n.messageIssueTime;
  }
  writeSeenState({ ids, lastSeenAt: newest });
}
