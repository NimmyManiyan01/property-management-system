'use client';

import Link from 'next/link';
import { Header } from '@/components/header';
import { SiteFooter } from '@/components/site-footer';
import { SitePage } from '@/components/site-page';
import { useArabic, useText } from '@/lib/language';

export default function NotFound() {
  const t = useText();
  return <>
    <Header />
    <main id="main"><SitePage arabic={useArabic()} eyebrow="404" title={t('We can’t find that page', 'تعذر العثور على الصفحة')} lede={t('The link may be old, or the address may have a typo.', 'قد يكون الرابط قديمًا أو العنوان غير صحيح.')}>
      <div className="site-actions"><Link href="/" className="landing-btn landing-btn-primary">{t('Go to the Home Page', 'الذهاب إلى الصفحة الرئيسية')}</Link></div>
    </SitePage></main>
    <SiteFooter />
  </>;
}
