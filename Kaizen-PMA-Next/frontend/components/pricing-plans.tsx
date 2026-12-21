'use client';

import { useState, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import './pricing-plans.css';

/** Percentage off when paying yearly. While this is 0, no saving is advertised. */
const annualDiscount = 0;
const units = { min: 10, max: 2000, step: 10, initial: 600 };

type Pair = [en: string, ar: string];
type Plan = { name: Pair; kicker: Pair; maxUnits: number; monthly: number | null; detail: Pair; items: Pair[] };

/** `name[0]` must match a plan in lib/enquiry-options. */
const plans: Plan[] = [
  {
    name: ['Core Operations', 'العمليات الأساسية'], kicker: ['For Growing Agencies | Core Operations', 'للشركات النامية | العمليات الأساسية'], maxUnits: 150, monthly: 1800,
    detail: ['Up to 150 units · Dubai Jurisdiction', 'حتى 150 وحدة · نطاق دبي'],
    items: [['All 5 Primary Role Portals', 'بوابات الأدوار الرئيسية الخمسة'], ['Interactive Property Explorer', 'مستكشف عقارات تفاعلي'], ['Maintenance & Owner Approval Workflow', 'مسار الصيانة وموافقات الملاك'], ['Monthly & Yearly Ledger Statements (AED)', 'كشوف شهرية وسنوية بالدرهم'], ['Email & SMS Notifications', 'إشعارات بالبريد والرسائل النصية'], ['Ejari Reference Tracking', 'تتبّع مراجع إيجاري']],
  },
  {
    name: ['Enterprise Dubai', 'مؤسسات دبي'], kicker: ['For Established Portfolios | Enterprise Dubai', 'للمحافظ القائمة | مؤسسات دبي'], maxUnits: 1000, monthly: 4200,
    detail: ['Up to 1,000 units · Full Dubai Coverage', 'حتى 1,000 وحدة · تغطية كاملة لدبي'],
    items: [['Unified AED Ledger & Reconciliation', 'دفتر موحد بالدرهم مع التسوية'], ['Profitability & Vacancy Reduction Engines', 'أدوات الربحية وتقليل الشواغر'], ['Building Health QR Asset Register', 'سجل أصول المبنى برموز QR'], ['Administrator-Controlled Optional CRM', 'إدارة علاقات اختيارية بتحكم المدير'], ['Dedicated Account Manager & SLA', 'مدير حساب مخصص واتفاقية خدمة'], ['Ejari & DEWA Status Tracking', 'تتبّع حالة إيجاري وديوا'], ['Property Transfer Document Checklists', 'قوائم مستندات نقل الملكية']],
  },
  {
    name: ['Private Deployment', 'النشر الخاص'], kicker: ['For Institutional Groups | Private Deployment', 'للمجموعات المؤسسية | النشر الخاص'], maxUnits: Infinity, monthly: null,
    detail: ['Unlimited units · Dedicated environment', 'وحدات غير محدودة · بيئة مخصصة'],
    items: [['Multi-Entity Isolation & Custom RBAC', 'فصل الكيانات وصلاحيات مخصصة'], ['Dubai Compliance Rule Configuration', 'إعداد قواعد الامتثال في دبي'], ['Data Migration & Accounting Webhooks', 'نقل البيانات والربط المحاسبي'], ['AI Operations Assistant & Audit Logs', 'مساعد تشغيل ذكي وسجلات تدقيق'], ['Dedicated Enterprise Cloud / Sovereign Hosting', 'سحابة مؤسسية مخصصة أو استضافة سيادية']],
  },
];

/** What the visitor picked, carried into the demo form. */
export type PlanChoice = { plan: string; units: number; billing: 'Monthly' | 'Annual' };

const text = {
  en: { question: 'How many units do you manage?', units: 'units', recommended: 'Recommended plan:', billing: 'Billing period', monthly: 'Monthly', annual: 'Annual', save: 'save', month: '/ mo', year: '/ yr', walkthrough: 'Request Walkthrough', custom: 'Custom Contract (AED)', currency: 'AED' },
  ar: { question: 'كم عدد الوحدات التي تديرها؟', units: 'وحدة', recommended: 'الخطة المقترحة:', billing: 'فترة الفوترة', monthly: 'شهري', annual: 'سنوي', save: 'وفّر', month: '/ شهر', year: '/ سنة', walkthrough: 'طلب جولة تعريفية', custom: 'عقد مخصص (بالدرهم)', currency: 'درهم' },
};

const format = (value: number) => value.toLocaleString('en-US');

function Ribbon() {
  return <svg className="plan-ribbon" viewBox="0 -1 142 144" aria-hidden="true">
    <defs>
      <linearGradient id="ribbon-face" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#b98f4a" /><stop offset=".28" stopColor="#f3dc9c" /><stop offset=".55" stopColor="#cfa75c" /><stop offset=".8" stopColor="#ecd08a" /><stop offset="1" stopColor="#a87d3a" />
      </linearGradient>
      <linearGradient id="ribbon-fold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8d6a32" /><stop offset="1" stopColor="#c69d54" /></linearGradient>
    </defs>
    <path d="M2 15 Q6 3 24 3 H40 L36 15 Z" fill="url(#ribbon-fold)" />
    <path d="M125 104 L137 100 V117 Q137 133 126 139 Z" fill="url(#ribbon-fold)" />
    <path d="M22 3 H60 Q68 3 74 9 L131 66 Q137 72 137 80 V117 Z" fill="url(#ribbon-face)" />
    <path d="M60 3 Q68 3 74 9 L131 66 Q137 72 137 80" fill="none" stroke="#fff0c4" strokeOpacity=".7" strokeWidth="1.4" />
  </svg>;
}

/** Glass shelf the cards stand on. Drawn so that y=50 is where the side cards end. */
function Shelf({ featured }: { featured: number }) {
  return <svg className="plans-shelf" viewBox="0 0 1928 230" aria-hidden="true">
    <defs>
      <linearGradient id="shelf-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fc0d8" stopOpacity=".08" /><stop offset="1" stopColor="#a9cbe2" stopOpacity=".26" /></linearGradient>
      <linearGradient id="shelf-front" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c4dbea" stopOpacity=".5" /><stop offset=".035" stopColor="#7f9db3" stopOpacity=".28" /><stop offset=".06" stopColor="#d5e7f2" stopOpacity=".42" /><stop offset=".065" stopColor="#5d7c93" stopOpacity=".34" />
        <stop offset=".5" stopColor="#a5c8df" stopOpacity=".5" />
        <stop offset=".935" stopColor="#5d7c93" stopOpacity=".34" /><stop offset=".94" stopColor="#d5e7f2" stopOpacity=".42" /><stop offset=".965" stopColor="#7f9db3" stopOpacity=".28" /><stop offset="1" stopColor="#c4dbea" stopOpacity=".5" />
      </linearGradient>
      <linearGradient id="shelf-edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c9deec" stopOpacity=".8" /><stop offset=".25" stopColor="#9dbbd0" stopOpacity=".45" /><stop offset=".5" stopColor="#f2faff" /><stop offset=".75" stopColor="#9dbbd0" stopOpacity=".45" /><stop offset="1" stopColor="#c9deec" stopOpacity=".8" /></linearGradient>
      <radialGradient id="shelf-light"><stop offset="0" stopColor="#d6ecfa" stopOpacity=".34" /><stop offset="1" stopColor="#d6ecfa" stopOpacity="0" /></radialGradient>
      <radialGradient id="shelf-warm"><stop offset="0" stopColor="#d9b878" stopOpacity=".26" /><stop offset="1" stopColor="#d9b878" stopOpacity="0" /></radialGradient>
      <radialGradient id="shelf-shadow"><stop offset="0" stopColor="#02060c" stopOpacity=".6" /><stop offset="1" stopColor="#02060c" stopOpacity="0" /></radialGradient>
      <clipPath id="shelf-clip"><path d="M168 7 H1760 Q1788 7 1804 20 L1896 98 Q1918 121 1884 122 H44 Q10 121 32 98 L124 20 Q140 7 168 7 Z" /></clipPath>
    </defs>
    <ellipse cx="964" cy="160" rx="960" ry="20" fill="url(#shelf-shadow)" />
    <ellipse cx="964" cy="196" rx="420" ry="34" fill="url(#shelf-warm)" />
    <g clipPath="url(#shelf-clip)">
      <rect width="1928" height="130" fill="url(#shelf-top)" />
      <ellipse cx="964" cy="80" rx="640" ry="60" fill="url(#shelf-light)" />
      <g className="shelf-reflections" fill="#cfe2ef" fillOpacity=".05" stroke="#cfe2ef" strokeOpacity=".2" strokeWidth="2">
        {plans.map((plan, index) => index === featured
          ? <rect key={plan.name[0]} x={158 + index * 550} y="95" width="512" height="90" rx="26" fill="#e3c27c" fillOpacity=".07" stroke="#e3c27c" strokeOpacity=".55" strokeWidth="3" />
          : <rect key={plan.name[0]} x={160 + index * 550} y="87" width="508" height="90" rx="26" />)}
      </g>
    </g>
    <path d="M168 7 H1760 Q1788 7 1804 20 L1896 98 Q1918 121 1884 122 H44 Q10 121 32 98 L124 20 Q140 7 168 7 Z" fill="none" stroke="#c9deec" strokeOpacity=".5" strokeWidth="2.5" />
    <path d="M21 108 Q14 122 44 122 H1884 Q1914 122 1907 108 L1910 140 Q1908 157 1884 157 H44 Q20 157 18 140 Z" fill="url(#shelf-front)" />
    <path d="M21 108 Q14 122 44 122 H1884 Q1914 122 1907 108" fill="none" stroke="url(#shelf-edge)" strokeWidth="3" />
    <path d="M21 108 L18 140 Q20 157 44 157 H1884 Q1908 157 1910 140 L1907 108" fill="none" stroke="url(#shelf-edge)" strokeWidth="2.5" />
  </svg>;
}

export function PricingPlans({ arabic, onChoose }: { arabic: boolean; onChoose: (choice: PlanChoice) => void }) {
  const [count, setCount] = useState(units.initial);
  const [annual, setAnnual] = useState(false);
  const t = arabic ? text.ar : text.en;
  const pick = arabic ? 1 : 0;
  const recommended = plans.findIndex(plan => count <= plan.maxUnits);
  const label = `${format(count)}${count === units.max ? '+' : ''} ${t.units}`;
  const fill = (count - units.min) / (units.max - units.min);

  return <>
    <div className="plan-finder" dir={arabic ? 'rtl' : 'ltr'}>
      <div className="plan-finder-row">
        <label htmlFor="plan-units">{t.question}</label>
        <output htmlFor="plan-units">{label}</output>
      </div>
      <input id="plan-units" type="range" min={units.min} max={units.max} step={units.step} value={count} aria-valuetext={label} style={{ '--fill': fill } as CSSProperties} onChange={event => setCount(Number(event.target.value))} />
      <div className="plan-finder-row">
        <p aria-live="polite">{t.recommended} <strong>{plans[recommended].name[pick]}</strong></p>
        <div className="plan-billing" role="group" aria-label={t.billing}>
          <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>{t.monthly}</button>
          <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>{t.annual}{annualDiscount > 0 && <em> · {t.save} {annualDiscount}%</em>}</button>
        </div>
      </div>
    </div>
    <div className="plans-stage">
      <div className="plans-grid" dir={arabic ? 'rtl' : 'ltr'}>
        {plans.map((plan, index) => {
          const featured = index === recommended;
          const price = plan.monthly === null ? null : annual ? Math.round(plan.monthly * 12 * (1 - annualDiscount / 100)) : plan.monthly;
          return <article className={`plan-card${featured ? ' plan-featured' : ''}`} key={plan.name[0]}>
            {featured && <Ribbon />}
            <p>{plan.kicker[pick]}</p>
            <h3>{price === null ? t.custom : <>{arabic ? <>{format(price)} {t.currency}</> : <>{t.currency} {format(price)}</>}<small> {annual ? t.year : t.month}</small></>}</h3>
            <span>{plan.detail[pick]}</span>
            <hr />
            <ul>{plan.items.map(item => <li key={item[0]}><Check size={17} aria-hidden="true" /> {item[pick]}</li>)}</ul>
            <a href="#demo" onClick={() => onChoose({ plan: plan.name[0], units: count, billing: annual ? 'Annual' : 'Monthly' })} className={`landing-btn ${featured ? 'landing-btn-primary' : 'landing-btn-secondary'}`}>{t.walkthrough}</a>
          </article>;
        })}
      </div>
      <Shelf featured={recommended} />
    </div>
  </>;
}
