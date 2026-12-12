import type { Metadata } from 'next';
import SatelliteTracker from '../components/satellites/SatelliteTracker';

export const metadata: Metadata = {
  title: 'Live Satellite Map - Sun Reader',
  description:
    'Real-time 3D map of Earth satellites (ISS, GPS, Starlink, weather) computed from CelesTrak orbital elements.',
};

export default function SatellitesPage() {
  return <SatelliteTracker />;
}
