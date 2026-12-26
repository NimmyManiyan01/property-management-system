import type { Metadata } from 'next';
import TenantWorkspace from '../../src/tenant/workspace';
import './tenant.css';

export const metadata: Metadata = {
  title: 'Tenant | Kaizen',
  robots: { index: false, follow: false },
};

export default function TenantPage() {
  return <TenantWorkspace />;
}
