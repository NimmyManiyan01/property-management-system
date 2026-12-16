import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'About Us' };

export default function About() {
  return <section className="shell page-section"><div className="panel content-panel">
    <h1>About Kaizen PMA</h1>
    <p>Kaizen PMA brings property discovery, listing, and management together for Qatar and the UAE.</p>
    <h2>Platform scope</h2>
    <p>The platform is designed around property marketing, leases, tenant and owner management, documents, and maintenance. The current local application includes account access, property discovery after sign-in, and owner listing.</p>
    <Link href="/#platform" className="btn btn-secondary">Back to the platform</Link>
  </div></section>;
}
