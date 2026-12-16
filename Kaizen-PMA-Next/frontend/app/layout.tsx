import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Kaizen PMA | Property management for Qatar & the UAE', template: '%s | Kaizen PMA' },
  description: 'Explore listings and manage property workflows in Qatar and the UAE.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
