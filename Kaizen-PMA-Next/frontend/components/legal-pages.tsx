'use client';

import Link from 'next/link';
import { useArabic } from '@/lib/language';
import { SitePage } from './site-page';

type Pair = readonly [en: string, ar: string];
const pages: Record<'privacy' | 'terms', { title: Pair; lede: Pair; sections: readonly (readonly [Pair, Pair])[] }> = {
  privacy: {
    title: ['Privacy notice', 'إشعار الخصوصية'],
    lede: ['What we collect on this website, why, and how to ask us about it.', 'ما الذي نجمعه في هذا الموقع ولماذا وكيف تسألنا عنه.'],
    sections: [
      [['What we collect', 'ما الذي نجمعه'], ['When you send a form: your name, contact details, company, city, and what you tell us about your property, services or question. When you create an account: your name, phone number, email address and password. When you subscribe to updates: your email address and your agreement to receive them.', 'عند إرسال نموذج: اسمك وبيانات التواصل والشركة والمدينة وما تخبرنا به عن عقارك أو خدماتك أو سؤالك. وعند إنشاء حساب: اسمك ورقم هاتفك وبريدك الإلكتروني وكلمة المرور. عند الاشتراك في المستجدات: بريدك الإلكتروني وموافقتك على تلقيها.']],
      [['Why we use it', 'لماذا نستخدمه'], ['To answer your enquiry, arrange a demo, review a provider application and run your account. We send marketing emails only if you subscribe, and you can unsubscribe at any time.', 'للرد على استفسارك وترتيب العرض التوضيحي ومراجعة طلبات المزودين وتشغيل حسابك. لا نرسل رسائل تسويقية إلا إذا اشتركت، ويمكنك إلغاء الاشتراك في أي وقت.']],
      [['Your browser', 'متصفحك'], ['This site remembers your language choice in your browser. Signing in uses a session cookie that keeps you signed in.', 'يحفظ الموقع لغتك المختارة في المتصفح. ويستخدم تسجيل الدخول ملف جلسة يبقيك متصلًا.']],
      [['Your choices', 'خياراتك'], ['You can ask to see, correct or delete your details. Use the contact form and choose “Privacy request”.', 'يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها. استخدم نموذج التواصل واختر «طلب يخص الخصوصية».']],
    ],
  },
  terms: {
    title: ['Terms of use', 'شروط الاستخدام'],
    lede: ['The basic rules for using this website.', 'القواعد الأساسية لاستخدام هذا الموقع.'],
    sections: [
      [['What Kaizen is', 'ما هي كايزن'], ['Kaizen PMA is property-management software. We are not a broker, a law firm or a government service, and we do not register leases on your behalf.', 'كايزن برنامج لإدارة العقارات. لسنا وسيطًا عقاريًا ولا مكتب محاماة ولا جهة حكومية، ولا نسجل العقود نيابة عنك.']],
      [['Sample information', 'المعلومات التوضيحية'], ['The buildings, figures and occupancy rates shown on the home page and in the sample portfolio are examples. They are not offers to sell or rent.', 'المباني والأرقام ونسب الإشغال في الصفحة الرئيسية والمحفظة التوضيحية أمثلة، وليست عروض بيع أو إيجار.']],
      [['Prices', 'الأسعار'], ['Prices on this website are a guide. Your contract sets the final price, users, storage, support and tax.', 'الأسعار في الموقع إرشادية. ويحدد عقدك السعر النهائي والمستخدمين والتخزين والدعم والضريبة.']],
      [['Your information', 'معلوماتك'], ['Send only details that are correct and that you are allowed to share, including details about properties that belong to someone else.', 'أرسل بيانات صحيحة ومسموحًا لك بمشاركتها فقط، بما في ذلك بيانات العقارات التي يملكها غيرك.']],
      [['Your account', 'حسابك'], ['Keep your password private and tell us if you think someone else has used your account.', 'حافظ على سرية كلمة المرور وأخبرنا إذا اعتقدت أن شخصًا آخر استخدم حسابك.']],
    ],
  },
};

export function LegalPage({ page }: { page: keyof typeof pages }) {
  const arabic = useArabic();
  const t = (pair: Pair) => pair[arabic ? 1 : 0];
  const { title, lede, sections } = pages[page];
  return <SitePage narrow arabic={arabic} eyebrow={t(['Legal', 'قانوني'])} title={t(title)} lede={t(lede)}>
    <div className="site-legal">
      <p className="site-notice">{t(['Draft. This text needs legal review before launch.', 'مسودة. يحتاج هذا النص إلى مراجعة قانونية قبل الإطلاق.'])}</p>
      {sections.map(([name, body]) => <section key={name[0]}><h2>{t(name)}</h2><p>{t(body)}</p></section>)}
      <Link href={page === 'privacy' ? '/contact?topic=privacy' : '/contact'} className="landing-btn landing-btn-secondary">{t(['Contact Us', 'اتصل بنا'])}</Link>
    </div>
  </SitePage>;
}
