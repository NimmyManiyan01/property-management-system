import type { Metadata } from 'next';
import { Explorer } from '@/components/properties';

export const metadata: Metadata = { title: 'Properties' };

export default function Properties() {
  return <section className="shell page-section">
    <div className="section-heading"><h1>Properties</h1><p>Explore published listings and manage your own.</p></div>
    <Explorer />
  </section>;
}
