import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import './workspace.css';
import { EnterpriseShell } from '../src/shared/enterprise-shell';

export const metadata: Metadata = {
  title: 'Property Agent | Kaizen',
  description: 'Kaizen assigned portfolio and leasing workspace',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><EnterpriseShell moduleName="workspace">{children}</EnterpriseShell></body></html>;
}
