import type { Metadata } from 'next';
import { AboutPage } from '@/components/info-pages';

export const metadata: Metadata = { title: 'About Us', description: 'Kaizen PMA is property-management software for residential portfolios in Qatar and Dubai.' };

export default function Page() {
  return <AboutPage />;
}
