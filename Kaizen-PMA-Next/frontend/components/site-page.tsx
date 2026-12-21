import type { ReactNode } from 'react';
import './site-pages.css';

/** Frame for every public page except the landing page: same canvas, type and spacing. */
export function SitePage({ arabic, eyebrow, title, lede, narrow, children }: { arabic: boolean; narrow?: boolean; eyebrow: string; title: string; lede?: string; children: ReactNode }) {
  return <div className="site-page" dir={arabic ? 'rtl' : 'ltr'}><div className={narrow ? 'site-shell is-narrow' : 'site-shell'}>
    <header className="site-page-head"><p className="site-eyebrow">{eyebrow}</p><h1>{title}</h1>{lede && <p>{lede}</p>}</header>
    {children}
  </div></div>;
}
