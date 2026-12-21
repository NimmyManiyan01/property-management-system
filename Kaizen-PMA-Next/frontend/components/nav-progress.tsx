'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import './nav-progress.css';

/** Gold line at the top of the window, shown from the click until the next page is on screen. */
export function NavProgress() {
  const path = usePathname();
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    const start = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.('a');
      if (!link || link.target || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.origin === location.origin && link.pathname !== location.pathname) setFrom(location.pathname);
    };
    document.addEventListener('click', start, true);
    return () => document.removeEventListener('click', start, true);
  }, []);

  const loading = from !== null && from === path;
  useEffect(() => {
    if (!loading) { setFrom(null); return; }
    const giveUp = window.setTimeout(() => setFrom(null), 30000);
    return () => window.clearTimeout(giveUp);
  }, [loading]);

  return loading ? <div className="nav-progress" aria-hidden="true" /> : null;
}
