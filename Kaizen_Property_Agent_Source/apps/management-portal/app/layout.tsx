import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import './workspace.css';

export const metadata: Metadata = {
  title: 'Property Agent | Kaizen',
  description: 'Kaizen assigned portfolio and leasing workspace',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
