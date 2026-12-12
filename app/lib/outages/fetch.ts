import 'server-only';

const UA = 'SunReader/1.0 (+https://github.com/DeguireYoann/sun-reader)';

/** Server-side GET with a timeout and Next.js data-cache revalidation. Throws on non-2xx. */
export async function fetchRaw(url: string, { revalidate, timeoutMs = 8000, accept = 'application/json' }: {
  revalidate: number;
  timeoutMs?: number;
  accept?: string;
}): Promise<Response> {
  const res = await fetch(url, {
    next: { revalidate },
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Accept: accept, 'User-Agent': UA },
  });
  if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
  return res;
}

/** Strips tags and decodes the few entities status feeds use. */
export function htmlToText(html: string): string {
  return html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export function truncate(s: string, max = 280): string {
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

export function isoOrNull(input: unknown): string | null {
  let v = input;
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'string' && /^\d{9,13}$/.test(v)) v = Number(v);
  const d = typeof v === 'number' ? new Date(v < 1e12 ? v * 1000 : v) : new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
