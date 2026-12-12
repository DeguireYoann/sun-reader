/**
 * Server-side JSON fetch with a timeout and Next.js data-cache revalidation.
 * Throws on network errors, timeouts and non-2xx responses.
 */
export async function fetchJson<T = unknown>(
  url: string,
  { revalidate, timeoutMs = 8000 }: { revalidate: number; timeoutMs?: number }
): Promise<T> {
  const res = await fetch(url, {
    next: { revalidate },
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Upstream ${new URL(url).host} responded ${res.status}`);
  }
  return (await res.json()) as T;
}

/** Parses an integer query param, returning `fallback` when absent and `null` when invalid / out of range. */
export function parseIntParam(
  raw: string | null | undefined,
  { min, max, fallback }: { min: number; max: number; fallback: number }
): number | null {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (!/^\d{1,3}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= min && n <= max ? n : null;
}

export function toNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}
