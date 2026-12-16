import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Contact Us' };

export default function Contact() {
  return <section className="shell page-section"><div className="panel content-panel">
    <h1>Contact Us</h1>
    <p>Contact details will be listed when the Kaizen support channel opens.</p>
    <Link href="/" className="btn btn-secondary">Back to home</Link>
  </div></section>;
}
