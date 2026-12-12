/** Severity shared by every outage source, worst last. */
export type Level = 'operational' | 'maintenance' | 'minor' | 'major' | 'critical' | 'unknown';

export const LEVEL_RANK: Record<Level, number> = {
  unknown: -1,
  operational: 0,
  maintenance: 1,
  minor: 2,
  major: 3,
  critical: 4,
};

export type ProviderCategory = 'Cloud' | 'Dev & hosting' | 'AI' | 'Communication';

export interface Incident {
  id: string;
  title: string;
  level: Level;
  /** Provider wording, e.g. "Investigating", "Degraded". */
  status: string;
  startedAt: string | null;
  updatedAt: string | null;
  url: string | null;
  detail?: string;
}

export interface ProviderStatus {
  id: string;
  name: string;
  category: ProviderCategory;
  level: Level;
  description: string;
  pageUrl: string;
  incidents: Incident[];
  /** Set when the status source could not be read. */
  error?: string;
}

export interface KevEntry {
  cveId: string;
  vendor: string;
  product: string;
  name: string;
  description: string;
  dateAdded: string;
  dueDate: string;
  ransomware: boolean;
}

export interface KevSummary {
  catalogVersion: string;
  total: number;
  addedLast30Days: number;
  latest: KevEntry[];
}

export interface InternetOutage {
  countryCode: string;
  countryName: string;
  /** IODA score: higher means a bigger drop in connectivity. */
  score: number;
  startedAt: string | null;
  durationMinutes: number | null;
  sources: string[];
}

export interface OutagesReport {
  updatedAt: string;
  providers: ProviderStatus[];
  kev: KevSummary | null;
  internet: InternetOutage[] | null;
  errors: string[];
}

export function worst(levels: Level[]): Level {
  return levels.reduce<Level>((w, l) => (LEVEL_RANK[l] > LEVEL_RANK[w] ? l : w), 'operational');
}
