import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-pages';

export const metadata: Metadata = { title: 'Privacy Notice' };

export default function Page() {
  return <LegalPage page="privacy" />;
}
