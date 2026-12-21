'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Building2, Check, MapPin } from 'lucide-react';
import { sampleProperties, type Text } from '@/lib/sample-properties';
import { DubaiMap } from './dubai-map';
import './signature-assets.css';

const stats: { value: string; label: Text }[] = [
  { value: '12', label: { en: 'Dubai Portfolios Active', ar: 'محفظة نشطة في دبي' } },
  { value: '420', label: { en: 'Units Under Management', ar: 'وحدة تحت الإدارة' } },
  { value: '95.8%', label: { en: 'Occupancy Rate', ar: 'معدل الإشغال' } },
];

const filters: { id: string; label: Text }[] = [
  { id: 'all', label: { en: 'All', ar: 'الكل' } },
  { id: 'dubai-marina', label: { en: 'Dubai Marina', ar: 'دبي مارينا' } },
  { id: 'downtown', label: { en: 'Downtown', ar: 'وسط المدينة' } },
  { id: 'palm-jumeirah', label: { en: 'Palm Jumeirah', ar: 'نخلة جميرا' } },
  { id: 'business-bay', label: { en: 'Business Bay', ar: 'الخليج التجاري' } },
  { id: 'dubai-hills', label: { en: 'Dubai Hills', ar: 'دبي هيلز' } },
  { id: 'jbr', label: { en: 'JBR', ar: 'جي بي آر' } },
];

export function SignatureAssets({ arabic }: { arabic: boolean }) {
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState<'map' | 'list'>('map');
  const t = (text: Text) => (arabic ? text.ar : text.en);
  const visible = filter === 'all' ? sampleProperties : sampleProperties.filter(asset => asset.id === filter);

  return <div className="sig-shell" dir={arabic ? 'rtl' : 'ltr'}>
    <header className="sig-head">
      <h2>{arabic ? 'أصول مميزة في أنحاء دبي' : 'Signature Assets Across Dubai'}</h2>
      <p>{arabic
        ? 'عينة من المحافظ السكنية في دبي بأرقام توضيحية. اختر موقعًا على الخريطة أو افتح أي عقار لعرض تفاصيله.'
        : 'A sample of residential portfolios with illustrative figures. Pick a place on the map, or open a property to see its details.'}</p>
    </header>

    <div className="sig-toolbar">
      <div className="sig-view" role="group" aria-label={arabic ? 'طريقة العرض' : 'View'}>
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>{arabic ? 'خريطة 3D' : '3D Map'}</button>
        <span aria-hidden="true">/</span>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>{arabic ? 'عرض القائمة' : 'List View'}</button>
      </div>
      <div className="sig-filter" role="group" aria-labelledby="sig-filter-label">
        <span id="sig-filter-label">{arabic ? 'تصفية حسب الموقع:' : 'Filter by Location:'}</span>
        {filters.map(({ id, label }) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{t(label)}</button>)}
      </div>
    </div>

    <div className={`sig-layout is-${view}`}>
      {view === 'map' && <div className="sig-map">
        <dl className="sig-stats">
          {stats.map(({ value, label }) => <div key={value}><dt>{t(label)}</dt><dd>{value}</dd></div>)}
        </dl>
        <DubaiMap arabic={arabic} selected={filter} onSelect={id => setFilter(current => (current === id ? 'all' : id))} />
      </div>}

      <div className="sig-panel">
        <ul className="sig-grid">
          {visible.map(asset => <li className={`sig-card sig-${asset.id}`} key={asset.id}>
            <div className="sig-stage">
              <Image src={`/signature-assets/${asset.id}.webp`} alt="" width={asset.width} height={asset.height} sizes="(max-width: 1100px) 40vw, 18vw" />
            </div>
            <div className="sig-info">
              <p className="sig-code" dir="ltr">{asset.code}</p>
              <h3><Link href={`/properties/${asset.id}`}>{t(asset.name)}</Link></h3>
              <div className="sig-details">
                <ul>
                  <li><MapPin aria-hidden="true" />{t(asset.area)}</li>
                  <li><Building2 aria-hidden="true" />{asset.units} {arabic ? 'وحدة' : 'Units'}</li>
                  <li className="sig-occupied"><Check aria-hidden="true" />{asset.occupancy}% {arabic ? 'مشغولة' : 'Occupied'}</li>
                </ul>
                <Image className="sig-photo" src={`/signature-assets/${asset.id}-photo.webp`} alt="" width={107} height={80} unoptimized />
              </div>
            </div>
          </li>)}
        </ul>
      </div>
    </div>
  </div>;
}
