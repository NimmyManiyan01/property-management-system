'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Building2, House, UserRound } from 'lucide-react';
import { cities, topics, trades } from '@/lib/enquiry-options';
import { useArabic } from '@/lib/language';
import { emailField, EnquiryForm, nameField, phoneField } from './enquiry-form';
import { OwnerPublish } from './properties';
import { PropertyEnquiryForm } from './property-enquiry-form';
import { SitePage } from './site-page';

type Pair = readonly [en: string, ar: string];
const words = (arabic: boolean) => (pair: Pair) => pair[arabic ? 1 : 0];

/** Numbered explanation shown beside a form. */
function Steps({ title, steps, arabic, children }: { title: Pair; steps: readonly (readonly [Pair, Pair])[]; arabic: boolean; children?: ReactNode }) {
  const t = words(arabic);
  return <div className="site-steps">
    <h2>{t(title)}</h2>
    <ol>{steps.map(([name, body]) => <li key={name[0]}><strong>{t(name)}</strong><p>{t(body)}</p></li>)}</ol>
    {children}
  </div>;
}

const aboutSections: readonly (readonly [Pair, Pair])[] = [
  [['What it does', 'ما الذي تقدمه'], ['Leases, rent and cheques, maintenance, documents, approvals and owner statements are linked to the same property record, so nobody has to enter them twice.', 'ترتبط العقود والإيجارات والشيكات والصيانة والمستندات والموافقات وكشوف الملاك بسجل العقار نفسه، فلا يُدخلها أحد مرتين.']],
  [['Who it is for', 'لمن صُممت'], ['Property-management companies that look after several owners and buildings, and landlords with more than one unit. Tenants and maintenance providers get their own access.', 'لشركات إدارة العقارات التي تدير مباني لعدة ملاك، وللملاك الذين يملكون أكثر من وحدة. وللمستأجرين ومزودي الصيانة وصول خاص بهم.']],
  [['Where we work', 'أين نعمل'], ['Qatar and Dubai, in English and Arabic. Each market keeps its own currency, documents and registration steps.', 'قطر ودبي، بالعربية والإنجليزية. ولكل سوق عملته ومستنداته وخطوات التسجيل الخاصة به.']],
  [['What we do not do', 'ما لا نقوم به'], ['Kaizen is software. We do not act as a broker, give legal advice or register leases with the government on your behalf. We help you track those steps.', 'كايزن برنامج. لا نعمل كوسيط عقاري ولا نقدم استشارات قانونية ولا نسجل العقود لدى الجهات الحكومية نيابة عنك، بل نساعدك على متابعة هذه الخطوات.']],
];

export function AboutPage() {
  const arabic = useArabic();
  const t = words(arabic);
  return <SitePage arabic={arabic} eyebrow={t(['About us', 'من نحن'])} title={t(['Property management for Qatar and Dubai', 'إدارة العقارات في قطر ودبي'])}
    lede={t(['Kaizen PMA is one system for running residential property portfolios, from the first lease to the owner’s statement.', 'كايزن نظام واحد لتشغيل محافظ العقارات السكنية، من أول عقد إيجار حتى كشف حساب المالك.'])}>
    <ul className="site-grid is-two">{aboutSections.map(([title, body]) => <li key={title[0]} className="site-card"><h2>{t(title)}</h2><p>{t(body)}</p></li>)}</ul>
    <div className="site-callout">
      <div><h2>{t(['See it with your own portfolio', 'جرّبه مع محفظتك'])}</h2><p>{t(['Tell us how many units you manage and we will show you how it fits.', 'أخبرنا بعدد الوحدات التي تديرها وسنريك كيف يناسبك.'])}</p></div>
      <div className="site-actions">
        <Link href="/#demo" className="landing-btn landing-btn-primary">{t(['Request a Demo', 'طلب عرض توضيحي'])} <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
    </div>
  </SitePage>;
}

/** Links can preselect a topic, for example /contact?topic=tenant. */
const topicLinks: Record<string, string> = { tenant: 'Tenant access', support: 'Support', privacy: 'Privacy request' };
const contactRoutes: readonly (readonly [Pair, Pair, string])[] = [
  [['See a demo', 'مشاهدة عرض توضيحي'], ['Walk through the platform with your own portfolio in mind.', 'جولة في المنصة بما يناسب محفظتك.'], '/#demo'],
  [['Add a property', 'إضافة عقار'], ['Tell us about a property you own, manage or are building.', 'أخبرنا عن عقار تملكه أو تديره أو تطوّره.'], '/add-property'],
  [['Join as a maintenance provider', 'الانضمام كمزود صيانة'], ['Apply to receive jobs in Qatar and the UAE.', 'قدّم طلبًا لاستلام الأعمال في قطر والإمارات.'], '/maintenance-provider'],
];

export function ContactPage() {
  const arabic = useArabic();
  const t = words(arabic);
  const [topic, setTopic] = useState('');
  useEffect(() => setTopic(topicLinks[new URLSearchParams(window.location.search).get('topic') ?? ''] ?? ''), []);
  return <SitePage arabic={arabic} eyebrow={t(['Contact', 'اتصل بنا'])} title={t(['How can we help?', 'كيف يمكننا مساعدتك؟'])}
    lede={t(['Send us a message and we will reply by email.', 'أرسل لنا رسالة وسنرد عليك عبر البريد الإلكتروني.'])}>
    <div className="site-split">
      <div className="site-stack">
        {contactRoutes.map(([title, body, href]) => <Link key={href} href={href} className="site-card site-link-card">
          <span><strong>{t(title)}</strong>{t(body)}</span><ArrowRight size={18} aria-hidden="true" />
        </Link>)}
      </div>
      <EnquiryForm key={topic} id="contact" kind="contact" arabic={arabic}
        title={['Send a message', 'أرسل رسالة']} lede={['Fields marked * are required.', 'الحقول المميزة بعلامة * مطلوبة.']}
        submit={['Send Message', 'إرسال الرسالة']} success={['Thank you. Your message has been received.', 'شكرًا، تم استلام رسالتك.']}
        fields={[nameField, emailField, { ...phoneField, optional: true }, { name: 'topic', type: 'select', label: ['Topic', 'الموضوع'], options: topics, value: topic, wide: 'mobile' }, { name: 'message', type: 'textarea', label: ['Message', 'الرسالة'], wide: 'full' }]} />
    </div>
  </SitePage>;
}

export function MaintenanceProviderPage() {
  const arabic = useArabic();
  const t = words(arabic);
  return <SitePage arabic={arabic} eyebrow={t(['Maintenance providers', 'مزودو الصيانة'])} title={t(['Work with Kaizen properties', 'اعمل مع عقارات كايزن'])}
    lede={t(['Apply once. When your documents are checked, managers can offer you jobs in your trade and area.', 'قدّم طلبك مرة واحدة. بعد مراجعة مستنداتك يمكن للمديرين عرض أعمال تناسب تخصصك ومنطقتك.'])}>
    <div className="site-split">
      <Steps arabic={arabic} title={['How it works', 'كيف تتم العملية']} steps={[
        [['Apply', 'قدّم الطلب'], ['Tell us your services and where you work.', 'أخبرنا بخدماتك ومناطق عملك.']],
        [['Send your documents', 'أرسل مستنداتك'], ['We will ask for your trade licence, insurance and technician certificates.', 'سنطلب الرخصة التجارية والتأمين وشهادات الفنيين.']],
        [['Agree terms', 'اتفق على الشروط'], ['Rate card, response times, warranty and payment.', 'قائمة الأسعار وأوقات الاستجابة والضمان والدفع.']],
        [['Start receiving jobs', 'ابدأ باستلام الأعمال'], ['Your account opens for the services we have approved.', 'يُفعَّل حسابك للخدمات المعتمدة.']],
      ]}><Link href="/solutions/maintenance-providers" className="site-more">{t(['See the provider workspace', 'اطّلع على مساحة عمل المزود'])} <ArrowRight size={16} aria-hidden="true" /></Link></Steps>
      <EnquiryForm id="vendor" kind="vendor" arabic={arabic}
        title={['Provider application', 'طلب انضمام مزود']} lede={['We will contact you to collect your documents.', 'سنتواصل معك لاستلام المستندات.']}
        submit={['Send Application', 'إرسال الطلب']} success={['Thank you. Your application has been received.', 'شكرًا، تم استلام طلبك.']}
        fields={[
          { name: 'company', label: ['Company name', 'اسم الشركة'], wide: 'mobile' }, { ...nameField, label: ['Contact person', 'الشخص المسؤول'] }, phoneField, emailField,
          { name: 'trade', type: 'select', label: ['Main service', 'الخدمة الرئيسية'], options: trades }, { name: 'city', type: 'select', label: ['City', 'المدينة'], options: cities },
          { name: 'licence', label: ['Trade licence number', 'رقم الرخصة التجارية'], optional: true, wide: 'full', maxLength: 60 },
          { name: 'message', type: 'textarea', label: ['Other services or areas', 'خدمات أو مناطق أخرى'], optional: true, wide: 'full' },
        ]} />
    </div>
  </SitePage>;
}

/** `form` must match a role in lib/enquiry-options. */
const roles = {
  owner: { icon: House, form: 'Owner', name: ['Owner', 'مالك'], body: ['You own the property and want to list or manage it.', 'تملك العقار وترغب في عرضه أو إدارته.'], title: ['Add a property you own', 'أضف عقارًا تملكه'], papers: ['Title deed, or a power of attorney if someone acts for you.', 'سند الملكية، أو وكالة إذا كان شخص آخر ينوب عنك.'] },
  agent: { icon: UserRound, form: 'Property Agent', name: ['Property Agent', 'وكيل عقاري'], body: ['You manage properties on behalf of owners.', 'تدير عقارات نيابة عن الملاك.'], title: ['Add properties you manage', 'أضف العقارات التي تديرها'], papers: ['Your licence and the management agreement with each owner.', 'رخصتك واتفاقية الإدارة مع كل مالك.'] },
  developer: { icon: Building2, form: 'Property Developer', name: ['Property Developer', 'مطوّر عقاري'], body: ['You have finished buildings or units on the way.', 'لديك مبانٍ جاهزة أو وحدات قيد التطوير.'], title: ['Add your development', 'أضف مشروعك العقاري'], papers: ['Your company registration and the project details.', 'السجل التجاري للشركة وتفاصيل المشروع.'] },
} as const;

export function AddPropertyPage() {
  const arabic = useArabic();
  const t = words(arabic);
  return <SitePage arabic={arabic} eyebrow={t(['Add & manage property', 'إضافة وإدارة عقار'])} title={t(['Who is adding the property?', 'من الذي يضيف العقار؟'])} lede={t(['Choose the option that fits you.', 'اختر ما يناسبك.'])}>
    <ul className="site-grid">
      {Object.entries(roles).map(([id, { icon: Icon, name, body }]) => <li key={id}><Link href={`/add-property/${id}`} className="site-card site-choice">
        <span className="site-icon"><Icon size={22} aria-hidden="true" /></span><h2>{t(name)}</h2><p>{t(body)}</p>
        <span className="site-more">{t(['Continue', 'متابعة'])} <ArrowRight size={16} aria-hidden="true" /></span>
      </Link></li>)}
    </ul>
  </SitePage>;
}

export function AddPropertyRolePage({ role }: { role: keyof typeof roles }) {
  const arabic = useArabic();
  const t = words(arabic);
  const item = roles[role];
  return <SitePage arabic={arabic} eyebrow={t(item.name)} title={t(item.title)} lede={t(['Send the basics now. We will contact you to finish setting it up.', 'أرسل البيانات الأساسية الآن، وسنتواصل معك لإكمال الإعداد.'])}>
    <div className="site-split">
      <Steps arabic={arabic} title={['What happens next', 'الخطوات التالية']} steps={[
        [['Send the details', 'أرسل التفاصيل'], ['Property type, city and number of units.', 'نوع العقار والمدينة وعدد الوحدات.']],
        [['Have your documents ready', 'جهّز مستنداتك'], item.papers],
        [['We set it up with you', 'نجهّزه معك'], ['Units, leases and people are added to your workspace.', 'تُضاف الوحدات والعقود والأشخاص إلى مساحة عملك.']],
      ]}>
        {role === 'owner' && <OwnerPublish />}
        <Link href="/add-property" className="site-more"><ArrowLeft size={16} aria-hidden="true" /> {t(['Choose a different role', 'اختيار دور آخر'])}</Link>
      </Steps>
      <PropertyEnquiryForm arabic={arabic} role={item.form} />
    </div>
  </SitePage>;
}
