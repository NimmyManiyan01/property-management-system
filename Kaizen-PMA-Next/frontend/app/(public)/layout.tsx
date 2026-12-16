import type { ReactNode } from 'react';
import Link from 'next/link';
import { Header } from '@/components/header';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <Header />
    <main id="main">{children}</main>
    <footer className="footer"><div className="shell footer-inner">
      <Link href="/" className="wordmark"><span className="wordmark-mark">K</span>Kaizen <span>PMA</span></Link>
      <span>Property management for Qatar and the UAE</span>
      <Link href="/contact">Contact Us</Link>
    </div></footer>
  </>;
}
