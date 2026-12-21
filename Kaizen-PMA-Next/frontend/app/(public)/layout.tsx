import type { ReactNode } from 'react';
import { Header } from '@/components/header';
import { NavProgress } from '@/components/nav-progress';
import { SiteFooter } from '@/components/site-footer';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <NavProgress />
    <Header />
    <main id="main">{children}</main>
    <SiteFooter />
  </>;
}
