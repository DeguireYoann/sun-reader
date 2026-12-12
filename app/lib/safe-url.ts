/**
 * Returns the URL only when it is an absolute http(s) link, else null.
 * Links from third-party feeds go through this before reaching an href,
 * so a poisoned feed can never inject javascript:, data: or other schemes.
 */
export function safeUrl(raw: unknown, base?: string): string | null {
  if (typeof raw !== 'string' || raw.length > 2048) return null;
  try {
    const u = new URL(raw.trim(), base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}
