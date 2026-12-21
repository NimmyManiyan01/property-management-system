'use client';

import { Headset, Mail } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useArabic } from '@/lib/language';
import { useEnquiry } from './use-enquiry';
import './site-footer.css';

/** [English, Arabic, address]. Only pages and sections that exist belong here. */
const columns = [
  { title: ['Quick links', 'روابط سريعة'], links: [['Property Explorer', 'مستكشف العقارات', '/properties'], ['Workspaces', 'مساحات العمل', '#workspaces'], ['Capabilities', 'الإمكانات', '#capabilities'], ['Pricing', 'الأسعار', '#pricing'], ['About', 'من نحن', '/about']] },
  { title: ['Our solutions', 'حلولنا'], links: [['Property Owners', 'الملاك', '/solutions/property-owners'], ['Property Agents', 'الوكلاء العقاريون', '/solutions/property-agents'], ['Developers', 'المطورون', '/add-property/developer'], ['Maintenance Providers', 'مزودو الصيانة', '/maintenance-provider'], ['Sign in', 'تسجيل الدخول', '/login']] },
];

function Subscribe({ arabic }: { arabic: boolean }) {
  const { status, submit, submitting, disabled } = useEnquiry('newsletter', arabic, arabic
    ? { success: 'شكرًا لك. تم تسجيل اشتراكك.', error: 'تعذر تسجيل اشتراكك. حاول مرة أخرى.' }
    : { success: 'Thank you. You are subscribed.', error: 'We could not subscribe you. Please try again.' });
  return <form className="home-footer-form" aria-label={arabic ? 'الاشتراك في المستجدات' : 'Subscribe to updates'} onSubmit={submit}>
    <div className="home-footer-field">
      <input name="email" type="email" required maxLength={254} autoComplete="email" aria-label={arabic ? 'البريد الإلكتروني' : 'Email address'} placeholder={arabic ? 'البريد الإلكتروني' : 'Email address'} />
      <button type="submit" disabled={disabled}>{submitting ? (arabic ? 'جارٍ الإرسال…' : 'Sending…') : (arabic ? 'اشترك' : 'Subscribe')}</button>
    </div>
    <label className="home-footer-consent">
      <input name="consent" type="checkbox" value="yes" required />
      <span>{arabic ? 'أوافق على تلقي رسائل كايزن التسويقية. يمكنني إلغاء الاشتراك في أي وقت.' : 'I agree to receive Kaizen marketing emails. I can unsubscribe at any time.'}</span>
    </label>
    <input className="home-footer-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <p className={`home-footer-status${status ? ` is-${status.kind}` : ''}`} role="status">{status?.message}</p>
  </form>;
}

export function SiteFooter() {
  const isHome = usePathname() === '/';
  const arabic = useArabic();
  const pick = arabic ? 1 : 0;
  const section = (address: string) => address.startsWith('#') ? `/${address}` : address;
  return <footer className="home-footer" dir={arabic ? 'rtl' : 'ltr'}><div className="home-footer-inner">
    <svg className="home-footer-word" viewBox="0 0 1000 118" aria-hidden="true">
      <defs><linearGradient id="home-footer-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d3b5e" stopOpacity=".72" /><stop offset="1" stopColor="#1d3b5e" stopOpacity=".2" /></linearGradient></defs>
      <text x="-9" y="116" textLength="1012" lengthAdjust="spacingAndGlyphs" fill="url(#home-footer-fade)">KAIZEN PMA</text>
    </svg>
    <div className="home-footer-top">
      <div className="home-footer-brand">
        {isHome
          ? <a href="#main"><span className="home-footer-mark" aria-hidden="true">K</span>Kaizen</a>
          : <Link href="/"><span className="home-footer-mark" aria-hidden="true">K</span>Kaizen</Link>}
        <p>{arabic ? 'منصة واحدة تجمع الملاك والوكلاء والمطورين ومزودي الصيانة لإدارة العقارات في قطر والإمارات العربية المتحدة.' : 'One platform connecting owners, agents, developers and maintenance providers to manage property across Qatar and the UAE.'}</p>
      </div>
      {columns.map(column => <nav key={column.title[0]} aria-label={column.title[pick]}>
        <h2>{column.title[pick]}</h2>
        <ul>{column.links.map(link => <li key={link[2]}>{isHome && link[2].startsWith('#') ? <a href={link[2]}>{link[pick]}</a> : <Link href={section(link[2])}>{link[pick]}</Link>}</li>)}</ul>
      </nav>)}
      <div className="home-footer-support">
        <h2>{arabic ? 'الدعم والاستفسارات' : 'Support & enquiries'}</h2>
        <ul>
          <li><Link href="/contact"><Mail aria-hidden="true" />{arabic ? 'اتصل بفريقنا' : 'Contact our team'}</Link></li>
          <li><Link href="/#demo"><Headset aria-hidden="true" />{arabic ? 'طلب عرض توضيحي' : 'Request a Demo'}</Link></li>
        </ul>
        <Subscribe arabic={arabic} />
      </div>
    </div>
    <div className="home-footer-bottom">
      <span>© {new Date().getFullYear()} Kaizen PMA · {arabic ? 'جميع الحقوق محفوظة.' : 'All Rights Reserved.'}</span>
      <span className="home-footer-legal"><Link href="/privacy">{arabic ? 'سياسة الخصوصية' : 'Privacy Policy'}</Link><Link href="/terms">{arabic ? 'شروط الخدمة' : 'Terms of Service'}</Link><a href="#main">{arabic ? 'العودة إلى الأعلى' : 'Back to top'}</a></span>
    </div>
  </div></footer>;
}
