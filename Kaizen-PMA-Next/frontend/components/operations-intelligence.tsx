'use client';

import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { AirVent, CalendarDays, ChartNoAxesCombined, ClipboardCheck, FileText, Gauge, ShieldCheck, Users } from 'lucide-react';
import './operations-intelligence.css';

const icons = [ChartNoAxesCombined, CalendarDays, ShieldCheck, FileText, Users, ClipboardCheck];
/** Labels sit over the matching spots in the picture; positions are in operations-intelligence.css. */
const pins = [['is-ac', AirVent], ['is-meter', Gauge], ['is-passport', FileText], ['is-inspection', ClipboardCheck]] as const;

const text = {
  en: {
    eyebrow: 'Operational Intelligence', first: 'Every property,', second: 'clear at a glance.',
    lede: 'Rent, repairs, condition and compliance in one place, for Qatar and the UAE.',
    alt: 'Cutaway of a furnished apartment with labels for air conditioning, meter reading, condition passport and move-in inspection',
    pins: ['AC health', 'DEWA meter', 'Condition passport', 'Move-in check'],
    features: [
      ['Property Profitability', 'See billed rent, cash collected and running costs side by side.'],
      ['Vacancy Reduction', 'Track unit readiness, turnover and enquiry-to-viewing progress.'],
      ['Building Health', 'QR-coded assets with service schedules and warranty alerts.'],
      ['Condition Passport', 'Room-by-room move-in and move-out checks with photos.'],
      ['Vendor Accountability', 'Compare quotes, track response times and dispatch technicians.'],
      ['Compliance Checks', 'Illustrative checks for Qatar and Dubai, including Ejari and DEWA.'],
    ],
    ledgers: ['Qatar: QAR ledger', 'UAE: AED ledger', 'One record for every role'],
  },
  ar: {
    eyebrow: 'الذكاء التشغيلي', first: 'كل عقار،', second: 'واضح بنظرة واحدة.',
    lede: 'الإيجار والصيانة وحالة العقار والامتثال في مكان واحد، لقطر والإمارات.',
    alt: 'مقطع لشقة مفروشة مع علامات للتكييف وقراءة العداد وجواز حالة العقار وفحص الاستلام',
    pins: ['حالة التكييف', 'عداد ديوا', 'جواز الحالة', 'فحص الاستلام'],
    features: [
      ['ربحية العقار', 'قارن الإيجار المفوتر والنقد المحصّل وتكاليف التشغيل جنبًا إلى جنب.'],
      ['تقليل الشواغر', 'تابع جاهزية الوحدات وتبدّل المستأجرين والتحول من الاستفسار إلى المعاينة.'],
      ['سلامة المبنى', 'أصول برموز QR مع جداول صيانة وتنبيهات الضمان.'],
      ['جواز حالة العقار', 'فحوصات الدخول والخروج لكل غرفة مع الصور.'],
      ['مساءلة المورّدين', 'قارن العروض وتابع أوقات الاستجابة وأرسل الفنيين.'],
      ['فحوصات الامتثال', 'فحوصات توضيحية لقطر ودبي، تشمل إيجاري وديوا.'],
    ],
    ledgers: ['قطر: دفتر بالريال القطري', 'الإمارات: دفتر بالدرهم', 'سجل واحد لكل الأدوار'],
  },
};

export function OperationsIntelligence({ arabic }: { arabic: boolean }) {
  const reduceMotion = useReducedMotion();
  const t = arabic ? text.ar : text.en;
  const rise = (delay = 0) => ({
    initial: reduceMotion ? false as const : { opacity: 0, y: 18 },
    whileInView: reduceMotion ? undefined : { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.5, delay: reduceMotion ? 0 : delay, ease: 'easeOut' as const },
  });

  return <section id="capabilities" className="landing-section insight" dir={arabic ? 'rtl' : 'ltr'} aria-labelledby="insight-title">
    <motion.header className="insight-head" {...rise()}>
      <p className="insight-eyebrow">{t.eyebrow}</p>
      <h2 id="insight-title">{t.first} <span>{t.second}</span></h2>
      <p>{t.lede}</p>
    </motion.header>

    <div className="insight-layout">
      <motion.figure className="insight-home" {...rise()}>
        <Image src="/operations-apartment-cutout.webp" alt={t.alt} width={996} height={640} sizes="(max-width: 1000px) 100vw, 50vw" />
        {pins.map(([place, Icon], index) => <span key={place} className={`insight-pin ${place}`} aria-hidden="true"><Icon />{t.pins[index]}</span>)}
      </motion.figure>

      <ul className="insight-cards">
        {t.features.map(([title, body], index) => {
          const Icon = icons[index];
          return <motion.li key={index} {...rise(index * 0.06)}>
            <span className="insight-icon"><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></span>
            <h3>{title}</h3>
            <p>{body}</p>
          </motion.li>;
        })}
      </ul>
    </div>

    <ul className="insight-ledgers">{t.ledgers.map(item => <li key={item}>{item}</li>)}</ul>
  </section>;
}
