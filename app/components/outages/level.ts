import type { Level } from '../../lib/outages/types';

export const LEVEL_STYLE: Record<Level, { color: string; label: string }> = {
  operational: { color: '#6fcf8e', label: 'Operational' },
  maintenance: { color: 'var(--orbit)', label: 'Maintenance' },
  minor: { color: 'var(--g1)', label: 'Minor issue' },
  major: { color: 'var(--sun-orange)', label: 'Major outage' },
  critical: { color: 'var(--g5)', label: 'Critical outage' },
  unknown: { color: 'var(--text-muted)', label: 'Unknown' },
};

export function timeAgo(iso: string | null, now: number): string {
  if (!iso) return '';
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}
