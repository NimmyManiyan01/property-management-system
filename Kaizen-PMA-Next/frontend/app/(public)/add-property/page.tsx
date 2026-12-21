import type { Metadata } from 'next';
import { AddPropertyPage } from '@/components/info-pages';

export const metadata: Metadata = { title: 'Add & Manage Property' };

export default function Page() {
  return <AddPropertyPage />;
}
