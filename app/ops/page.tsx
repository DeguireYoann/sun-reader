import type { Metadata } from 'next';
import OpsConsole from '../components/ops/OpsConsole';

export const metadata: Metadata = {
  title: 'Ops globe · Sun Reader',
  description: 'One 3D globe with live satellites, the ISS, earthquakes, disaster alerts and natural events, plus a briefing of cloud outages and cyber threats.',
};

export default function OpsPage() {
  return <OpsConsole />;
}
