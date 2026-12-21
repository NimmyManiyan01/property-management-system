import type { Metadata } from 'next';
import { MaintenanceProviderPage } from '@/components/info-pages';

export const metadata: Metadata = { title: 'Maintenance Providers', description: 'Apply to receive maintenance jobs from properties managed on Kaizen.' };

export default function Page() {
  return <MaintenanceProviderPage />;
}
