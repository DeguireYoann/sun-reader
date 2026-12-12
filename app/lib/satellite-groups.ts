// Satellite groups served by CelesTrak's GP API.
// Shared by the API route (whitelist) and the client (filter chips).

export interface SatelliteGroup {
  id: string; // CelesTrak GROUP name
  label: string;
  description: string;
  color: string;
  /** Max satellites returned to keep the browser fast. */
  limit?: number;
}

export const SATELLITE_GROUPS: SatelliteGroup[] = [
  { id: 'stations', label: 'Space stations', description: 'ISS, Tiangong and visiting vehicles', color: '#ff6b9d' },
  { id: 'visual', label: 'Brightest', description: '100 or so brightest satellites, visible to the naked eye', color: '#ffc107' },
  { id: 'gps-ops', label: 'GPS', description: 'Operational GPS constellation', color: '#4cdc8f' },
  { id: 'galileo', label: 'Galileo', description: 'European navigation constellation', color: '#4c7cdc' },
  { id: 'weather', label: 'Weather', description: 'Weather and Earth-observation satellites', color: '#5fd3f3' },
  { id: 'science', label: 'Science', description: 'Space science missions', color: '#c44cdc' },
  { id: 'geo', label: 'Geostationary', description: 'Active satellites in geostationary orbit', color: '#ff6b35', limit: 800 },
  { id: 'starlink', label: 'Starlink', description: 'SpaceX Starlink (subset for performance)', color: '#e0e0ff', limit: 1500 },
];

export const DEFAULT_GROUP = 'stations';

export function getGroup(id: string | null | undefined): SatelliteGroup | undefined {
  return SATELLITE_GROUPS.find((g) => g.id === id);
}

/** Subset of a CelesTrak OMM record: only what SGP4 and the UI need. */
export interface SatelliteOMM {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  EPHEMERIS_TYPE: number;
  CLASSIFICATION_TYPE: string;
  NORAD_CAT_ID: number;
  ELEMENT_SET_NO: number;
  REV_AT_EPOCH: number;
  BSTAR: number;
  MEAN_MOTION_DOT: number;
  MEAN_MOTION_DDOT: number;
}

export interface SatellitesResponse {
  group: string;
  count: number;
  total: number;
  fetchedAt: string;
  satellites: SatelliteOMM[];
}
