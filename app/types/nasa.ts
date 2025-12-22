export interface CMEEvent {
  activityID: string;
  startTime: string;
  sourceLocation?: string;
  activeRegionNum?: number;
  note?: string;
  instruments?: {
    displayName: string;
  }[];
  cmeAnalyses?: {
    time21_5: string;
    latitude: number;
    longitude: number;
    halfAngle: number;
    speed: number;
    type: string;
  }[];
}

export interface SolarFlare {
  flrID: string;
  beginTime: string;
  peakTime: string;
  endTime?: string;
  classType: string;
  sourceLocation?: string;
  activeRegionNum?: number;
  note?: string;
  instruments?: {
    displayName: string;
  }[];
}

export interface GeomagneticStorm {
  gstID: string;
  startTime: string;
  allKpIndex?: {
    observedTime: string;
    kpIndex: number;
    source: string;
  }[];
  linkedEvents?: {
    activityID: string;
  }[];
}

export interface SolarData {
  cme: CMEEvent[];
  flares: SolarFlare[];
  storms: GeomagneticStorm[];
  lastUpdated: string;
}

export interface NASANotification {
  messageID: string;
  messageType: string;
  messageURL: string;
  messageIssueTime: string;
  messageBody: string;
}

export type NotificationType = 'all' | 'FLR' | 'SEP' | 'CME' | 'IPS' | 'MPC' | 'GST' | 'RBE' | 'report';
