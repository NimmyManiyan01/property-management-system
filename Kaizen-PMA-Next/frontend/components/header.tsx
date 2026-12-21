'use client';

import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { currentAccount, messageOf, request } from '@/lib/api';

type NavLink = readonly [en: string, ar: string, href: string];
/** The same links on every page, so nothing moves when you leave the landing page. */
const links: readonly NavLink[] = [
  ['Platform', 'المنصة', '/#platform'], ['Solutions', 'الحلول', '/#workspaces'], ['Capabilities', 'الإمكانات', '/#capabilities'],
  ['Pricing', 'الأسعار', '/#pricing'], ['Contact', 'اتصل بنا', '/contact'],
];

export function Header() {
  const path = usePathname();
  const isHome = path === '/';
  const [menu, setMenu] = useState(false);
  const [compact, setCompact] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState<'en' | 'ar'>('en');
  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('lang');
    const next = requested === 'ar' || (requested !== 'en' && window.localStorage.getItem('kaizen-language') === 'ar') ? 'ar' : 'en';
    setLanguage(next);
    // A language chosen through the address is kept for the pages that follow.
    if (requested === next) window.localStorage.setItem('kaizen-language', next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    const syncLanguage = (event: Event) => {
      const value = (event as CustomEvent<'en' | 'ar'>).detail;
      setLanguage(value);
      document.documentElement.lang = value;
      document.documentElement.dir = value === 'ar' ? 'rtl' : 'ltr';
    };
    window.addEventListener('kaizen-language-change', syncLanguage);
    return () => window.removeEventListener('kaizen-language-change', syncLanguage);
  }, []);

  function changeLanguage(next: 'en' | 'ar') {
    setLanguage(next);
    window.localStorage.setItem('kaizen-language', next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    window.dispatchEvent(new CustomEvent('kaizen-language-change', { detail: next }));
  }

  useEffect(() => {
    let active = true;
    currentAccount()
      .then(account => { if (active) setSignedIn(account?.accountType === 'PUBLIC'); })
      .catch(() => { if (active) setSignedIn(false); });

    return () => { active = false; };
  }, [path]);

  // The home navbar is full width over the hero, then shrinks once the next slide passes mid-screen.
  useEffect(() => {
    const hero = isHome ? document.querySelector('.landing-hero') : null;
    if (!hero) {
      setCompact(false);
      return;
    }
    const observer = new IntersectionObserver(entries => setCompact(!entries[entries.length - 1].isIntersecting), { rootMargin: '-50% 0px 0px 0px' });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [isHome]);

  async function signOut() {
    try {
      await request('/auth/logout', { method: 'POST' });
      location.assign('/');
    } catch (failure) {
      setError(messageOf(failure, language === 'ar'));
    }
  }

  return <header className={isHome ? `site-header site-header-home${compact ? ' is-compact' : ''}` : 'site-header site-header-inner'}>
    <div className="shell nav-wrap">
      <Link href="/" className="wordmark" onClick={() => setMenu(false)}>
        <span className="wordmark-mark">K</span>Kaizen <span>PMA</span>
      </Link>

      <button className="menu-toggle" type="button" aria-expanded={menu} aria-controls="site-navigation"
        aria-label={menu ? t('Close menu', 'إغلاق القائمة') : t('Open menu', 'فتح القائمة')} onClick={() => setMenu(value => !value)}>
        {menu ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
      </button>

      <div id="site-navigation" className={menu ? 'nav-content open' : 'nav-content'}>
        <nav className="main-nav" aria-label={t('Main', 'الرئيسية')}>
          {links.map(([en, ar, href]) => isHome && href.startsWith('/#')
            ? <a key={href} href={href.slice(1)} onClick={() => setMenu(false)}>{t(en, ar)}</a>
            : <Link key={href} href={href} onClick={() => setMenu(false)} aria-current={path === href ? 'page' : undefined}>{t(en, ar)}</Link>)}
        </nav>

        <nav className="nav-actions" aria-label={t('Property and account', 'العقار والحساب')}>
          <span className="language-switcher" role="group" aria-label={t('Language', 'اللغة')}>
            <button type="button" lang="ar" aria-pressed={language === 'ar'} className={language === 'ar' ? 'language-control active' : 'language-control'} onClick={() => changeLanguage('ar')}>عربي</button>
            <span aria-hidden="true">/</span>
            <button type="button" lang="en" aria-pressed={language === 'en'} className={language === 'en' ? 'language-control active' : 'language-control'} onClick={() => changeLanguage('en')}>English</button>
          </span>
          {signedIn
            ? <button type="button" className="text-button" onClick={signOut}>{t('Sign out', 'تسجيل الخروج')}</button>
            : <Link href="/login" onClick={() => setMenu(false)}>{t('Sign in', 'تسجيل الدخول')}</Link>}
        </nav>
      </div>
    </div>
    {error && <p className="shell notice error" role="alert">{error}</p>}
  </header>;
}
