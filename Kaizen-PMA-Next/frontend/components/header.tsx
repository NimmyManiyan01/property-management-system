'use client';

import { useEffect, useState } from 'react';
import { Building2, Menu, Wrench, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { currentAccount, messageOf, request } from '@/lib/api';

const links = [
  ['Platform', '/#platform'],
  ['Properties', '/properties'],
  ['Portfolio', '/#portfolio'],
  ['About', '/about'],
  ['Contact', '/contact'],
] as const;

export function Header() {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    currentAccount()
      .then(account => { if (active) setSignedIn(account?.accountType === 'PUBLIC'); })
      .catch(() => { if (active) setSignedIn(false); });

    return () => { active = false; };
  }, [path]);

  async function signOut() {
    try {
      await request('/auth/logout', { method: 'POST' });
      location.assign('/');
    } catch (failure) {
      setError(messageOf(failure));
    }
  }

  return <header className="site-header">
    <div className="shell nav-wrap">
      <Link href="/" className="wordmark" onClick={() => setMenu(false)}>
        <span className="wordmark-mark">K</span>Kaizen <span>PMA</span>
      </Link>

      <button className="menu-toggle" type="button" aria-expanded={menu} aria-controls="site-navigation"
        aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu(value => !value)}>
        {menu ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
      </button>

      <div id="site-navigation" className={menu ? 'nav-content open' : 'nav-content'}>
        <nav className="main-nav" aria-label="Main">
          {links.map(([label, href]) => href.startsWith('/#')
            ? <a key={href} href={path === '/' ? href.slice(1) : href} onClick={() => setMenu(false)}>{label}</a>
            : <Link key={href} href={href} onClick={() => setMenu(false)}
                aria-current={path === href ? 'page' : undefined}>{label}</Link>)}
        </nav>

        <nav className="nav-actions" aria-label="Property and account">
          <Link href="/maintenance-provider" className="nav-action" onClick={() => setMenu(false)}>
            <Wrench size={16} aria-hidden="true" /> <span>Maintenance</span>
          </Link>
          {signedIn
            ? <button type="button" className="text-button" onClick={signOut}>Sign out</button>
            : <Link href="/login" onClick={() => setMenu(false)}>Sign in</Link>}
          <Link href="/add-property" className="btn btn-nav" onClick={() => setMenu(false)}>
            <Building2 size={17} aria-hidden="true" /> Add &amp; Manage Property
          </Link>
        </nav>
      </div>
    </div>
    {error && <p className="shell notice error" role="alert">{error}</p>}
  </header>;
}