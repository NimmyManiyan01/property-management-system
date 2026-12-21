'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Building2, HandCoins, ShieldCheck, Users, Wrench } from 'lucide-react';
import './workspace-engine.css';

const icons = [ShieldCheck, Building2, HandCoins, Users, Wrench];
/** Pages under /solutions, in the same order as the cards. */
const pages = ['company-administrators', 'property-agents', 'property-owners', 'tenants', 'maintenance-providers'];

const text = {
  en: {
    eyebrow: 'The Kaizen operational engine', title: 'Five Primary Workspaces.', accent: 'One Reconciled AED Ledger.',
    lede: 'Every role gets its own view, and all of them share one ledger.',
    cards: [
      { title: 'Company Administrators', body: 'Portfolios, access and compliance.' },
      { title: 'Property Agents', body: 'Leases, Ejari and enquiries.' },
      { title: 'Property Owners', body: 'Income, costs and approvals.' },
      { title: 'Tenants', body: 'Rent, documents and move-in.' },
      { title: 'Maintenance Providers', body: 'Work orders and job updates.' },
    ],
    marina: 'Dubai Marina', downtown: 'Downtown Dubai', palm: 'Palm Jumeirah',
    launch: 'Explore Properties',
    art: 'Illustrated Dubai city model connected to one reconciled AED ledger',
  },
  ar: {
    eyebrow: 'محرك كايزن التشغيلي', title: 'خمس مساحات عمل رئيسية.', accent: 'دفتر موحد واحد بالدرهم.',
    lede: 'لكل دور واجهته الخاصة، وتشترك جميعها في دفتر واحد.',
    cards: [
      { title: 'مديرو الشركات', body: 'المحافظ والصلاحيات والامتثال.' },
      { title: 'الوكلاء العقاريون', body: 'عقود الإيجار وإيجاري والاستفسارات.' },
      { title: 'الملاك', body: 'الدخل والتكاليف والموافقات.' },
      { title: 'المستأجرون', body: 'الإيجار والمستندات والانتقال.' },
      { title: 'مزودو الصيانة', body: 'أوامر العمل وتحديثات التنفيذ.' },
    ],
    marina: 'دبي مارينا', downtown: 'وسط مدينة دبي', palm: 'نخلة جميرا',
    launch: 'استكشف العقارات',
    art: 'نموذج مرسوم لمدينة دبي متصل بدفتر موحد واحد بالدرهم',
  },
};

/** Lights on the platform rim in the artwork, as fractions of its width and height. */
const sockets = [[0.1331, 0.5365], [0.1142, 0.5615], [0.1022, 0.5864], [0.0954, 0.6113], [0.0914, 0.6362]];

/** Draws one line from each card to its light on the platform, following the real layout. */
function useConnectors(arabic: boolean) {
  const root = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ path: string; x: number; y: number }[]>([]);
  useEffect(() => {
    const element = root.current;
    const scene = element?.querySelector('.engine-scene');
    if (!element || !scene) return;
    const measure = () => {
      const box = element.getBoundingClientRect();
      const art = scene.getBoundingClientRect();
      const side = arabic ? -1 : 1;
      setLines([...element.querySelectorAll('.engine-card')].map((card, index) => {
        const from = card.getBoundingClientRect();
        const x = (arabic ? from.left : from.right) - box.left;
        const y = from.top + from.height / 2 - box.top;
        const endX = (arabic ? art.right - sockets[index][0] * art.width : art.left + sockets[index][0] * art.width) - box.left;
        const endY = art.top + sockets[index][1] * art.height - box.top;
        // Outer lines turn later than inner ones, so they never cross.
        const turn = x + (endX - x) * [0.44, 0.33, 0.22, 0.33, 0.44][index];
        const down = endY > y ? 1 : -1;
        const bend = Math.min(26, Math.abs(endY - y) / 2);
        return { x, y, path: `M${x} ${y}H${turn - side * bend}Q${turn} ${y} ${turn} ${y + down * bend}V${endY - down * bend}Q${turn} ${endY} ${turn + side * bend} ${endY}H${endX}` };
      }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(scene);
    return () => observer.disconnect();
  }, [arabic]);
  return { root, lines };
}

export function WorkspaceEngine({ arabic }: { arabic: boolean }) {
  const t = arabic ? text.ar : text.en;
  const { root, lines } = useConnectors(arabic);

  return <div id="workspaces" ref={root} className="engine" dir={arabic ? 'rtl' : 'ltr'}>
    <div className="engine-head">
      <p className="landing-eyebrow">{t.eyebrow}</p>
      <h2>{t.title}<br /><span>{t.accent}</span></h2>
      <p>{t.lede}</p>
    </div>

    <div className="engine-scene">
      <Image src={arabic ? '/kaizen-engine-city-rtl.webp' : '/kaizen-engine-city.webp'} alt={t.art} width={1488} height={1204} unoptimized />
      <div className="engine-tag is-marina">{t.marina}</div>
      <div className="engine-tag is-downtown">{t.downtown}</div>
      <div className="engine-tag is-palm">{t.palm}</div>
      <Link href="/properties" className="engine-explorer">{t.launch} <ArrowRight size={17} aria-hidden="true" /></Link>
    </div>

    <svg className="engine-lines" aria-hidden="true">
      {lines.map((line, index) => <g key={index}>
        <path d={line.path} />
        <path d={line.path} pathLength={100} className="engine-pulse" style={{ animationDelay: `${index * -0.9}s` }} />
        <circle cx={line.x} cy={line.y} r="5" />
      </g>)}
    </svg>

    <ol className="engine-cards">
      {t.cards.map((card, index) => {
        const Icon = icons[index];
        return <li className="engine-card" key={index}>
          <Link href={`/solutions/${pages[index]}`}>
            <span className="engine-icon"><Icon size={21} aria-hidden="true" /></span>
            <span className="engine-card-text"><strong>{card.title}</strong>{card.body}</span>
            <ArrowRight className="engine-arrow" size={17} aria-hidden="true" />
          </Link>
        </li>;
      })}
    </ol>
  </div>;
}
