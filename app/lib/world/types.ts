export interface Quake {
  id: string;
  mag: number;
  place: string;
  time: string;
  lat: number;
  lon: number;
  depthKm: number | null;
  tsunami: boolean;
  /** USGS PAGER alert: green, yellow, orange, red. */
  alert: string | null;
  url: string;
}

export type NaturalCategory = 'Wildfires' | 'Volcanoes' | 'Severe Storms' | 'Floods' | 'Sea and Lake Ice' | 'Other';

export interface NaturalEvent {
  id: string;
  title: string;
  category: NaturalCategory;
  date: string | null;
  lat: number;
  lon: number;
  magnitude: string | null;
  url: string | null;
}

export type DisasterType = 'EQ' | 'TC' | 'FL' | 'VO' | 'DR' | 'WF' | 'OTHER';
export type AlertLevel = 'Green' | 'Orange' | 'Red';

export interface Disaster {
  id: string;
  type: DisasterType;
  name: string;
  country: string;
  alert: AlertLevel;
  severity: string;
  from: string | null;
  lat: number;
  lon: number;
  url: string | null;
}

export interface Headline {
  title: string;
  url: string;
  domain: string;
  country: string;
  seenAt: string | null;
}

export interface WorldReport {
  updatedAt: string;
  quakes: Quake[] | null;
  natural: NaturalEvent[] | null;
  disasters: Disaster[] | null;
  headlines: Headline[] | null;
  errors: string[];
}
