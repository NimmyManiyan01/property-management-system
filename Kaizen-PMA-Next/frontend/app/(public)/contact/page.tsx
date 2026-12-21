import type { Metadata } from 'next';
import { ContactPage } from '@/components/info-pages';

export const metadata: Metadata = { title: 'Contact Us', description: 'Send a message to the Kaizen PMA team.' };

export default function Page() {
  return <ContactPage />;
}
