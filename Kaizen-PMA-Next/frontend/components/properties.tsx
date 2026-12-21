'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, MapPin, Search } from 'lucide-react';
import { ApiError, currentAccount, fields, messageOf, request, type Account, type Listing } from '@/lib/api';
import { useArabic, useText } from '@/lib/language';
import { sampleProperties, type SampleProperty } from '@/lib/sample-properties';
import { SitePage } from './site-page';

/** Who is signed in: undefined while checking, null when signed out. */
function useAccount() {
  const [account, setAccount] = useState<Account | null | undefined>();
  const [error, setError] = useState<unknown>();
  const load = useCallback(() => {
    setAccount(undefined);
    setError(undefined);
    currentAccount().then(session => setAccount(session?.accountType === 'PUBLIC' ? session : null)).catch(setError);
  }, []);
  useEffect(load, [load]);
  return { account, error, retry: load };
}

/** Published and own listings from the Kaizen API, for people who are signed in. Stays out of the way while the API is offline. */
function LiveListings() {
  const t = useText();
  const arabic = useArabic();
  const { account, error, retry } = useAccount();
  const [lists, setLists] = useState<{ published: Listing[]; owned: Listing[] }>();
  const [failure, setFailure] = useState<unknown>();

  useEffect(() => {
    if (!account) return;
    let active = true;
    Promise.all([request<Listing[]>('/explorer/properties'), request<Listing[]>('/owner/properties')])
      .then(([published, owned]) => { if (active) setLists({ published, owned }); })
      .catch(reason => { if (active) setFailure(reason); });
    return () => { active = false; };
  }, [account]);

  const problem = error ?? failure;
  if (problem instanceof ApiError && problem.status >= 500) return null;
  if (problem) return <div className="site-callout is-quiet" role="status">
    <div><h2>{t('Published listings', 'العقارات المنشورة')}</h2><p>{messageOf(problem, arabic)}</p></div>
    <div className="site-actions"><button type="button" className="landing-btn landing-btn-secondary" onClick={() => { setFailure(undefined); retry(); }}>{t('Try Again', 'إعادة المحاولة')}</button></div>
  </div>;
  if (account === undefined || (account && !lists)) return null;
  if (!account) return <div className="site-callout is-quiet">
    <div><h2>{t('Published listings', 'العقارات المنشورة')}</h2><p>{t('Sign in to see published listings and manage your own.', 'سجّل الدخول لعرض العقارات المنشورة وإدارة عقاراتك.')}</p></div>
    <div className="site-actions">
      <Link href="/login" className="landing-btn landing-btn-primary">{t('Sign In', 'تسجيل الدخول')}</Link>
    </div>
  </div>;

  const groups = [[t('Published listings', 'العقارات المنشورة'), lists?.published ?? []], [t('My listings', 'عقاراتي'), lists?.owned ?? []]] as const;
  return <>{groups.map(([title, items]) => <section key={title} className="site-block">
    <h2>{title}</h2>
    {items.length
      ? <ul className="site-grid">{items.map(item => <li key={item.id} className="site-card"><h3>{item.title}</h3><p className="site-place"><MapPin size={16} aria-hidden="true" /> {item.city}</p></li>)}</ul>
      : <p className="site-status">{t('Nothing here yet.', 'لا يوجد شيء هنا بعد.')}</p>}
  </section>)}</>;
}

const sorts = {
  code: (a: SampleProperty, b: SampleProperty) => a.code.localeCompare(b.code),
  units: (a: SampleProperty, b: SampleProperty) => b.units - a.units,
  occupancy: (a: SampleProperty, b: SampleProperty) => b.occupancy - a.occupancy,
};

export function Explorer() {
  const t = useText();
  const arabic = useArabic();
  const lang = arabic ? 'ar' : 'en';
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const [sort, setSort] = useState<keyof typeof sorts>('code');
  const wanted = query.trim().toLowerCase();
  const found = sampleProperties
    .filter(item => (!area || item.id === area) && (!wanted || [item.code, item.name.en, item.name.ar, item.area.en, item.area.ar].some(text => text.toLowerCase().includes(wanted))))
    .sort(sorts[sort]);

  return <SitePage arabic={arabic} eyebrow={t('Property explorer', 'مستكشف العقارات')} title={t('Explore properties', 'استكشف العقارات')}
    lede={t('Search the sample portfolio to see how Kaizen presents a property. The figures are illustrative.', 'ابحث في المحفظة التوضيحية لترى كيف تعرض كايزن العقار. الأرقام توضيحية.')}>
    <LiveListings />
    <section className="site-block" aria-labelledby="sample-title">
      <div className="site-block-head">
        <h2 id="sample-title">{t('Sample portfolio', 'المحفظة التوضيحية')}</h2>
        <div className="site-filters" role="search">
          <label className="site-search"><span className="site-hidden">{t('Search', 'بحث')}</span><Search size={17} aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Name, area or code', 'الاسم أو المنطقة أو الرمز')} /></label>
          <label><span className="site-hidden">{t('Location', 'الموقع')}</span><select value={area} onChange={event => setArea(event.target.value)}>
            <option value="">{t('All locations', 'كل المواقع')}</option>
            {sampleProperties.map(item => <option key={item.id} value={item.id}>{item.area[lang]}</option>)}
          </select></label>
          <label><span className="site-hidden">{t('Sort by', 'الترتيب حسب')}</span><select value={sort} onChange={event => setSort(event.target.value as keyof typeof sorts)}>
            <option value="code">{t('Property code', 'رمز العقار')}</option>
            <option value="units">{t('Most units', 'الأكثر وحدات')}</option>
            <option value="occupancy">{t('Highest occupancy', 'الأعلى إشغالًا')}</option>
          </select></label>
        </div>
      </div>
      <p className="site-status" role="status">{t(`Showing ${found.length} of ${sampleProperties.length}`, `عرض ${found.length} من ${sampleProperties.length}`)}</p>
      {found.length
        ? <ul className="site-grid">{found.map(item => <li key={item.id}><Link href={`/properties/${item.id}`} className="site-card site-property">
          <Image src={`/signature-assets/${item.id}.webp`} alt="" width={item.width} height={item.height} sizes="(max-width: 780px) 90vw, 24rem" />
          <span className="site-code" dir="ltr">{item.code}</span>
          <h3>{item.name[lang]}</h3>
          <span className="site-place"><MapPin size={16} aria-hidden="true" /> {item.area[lang]}</span>
          <span className="site-facts"><span>{item.units} {t('units', 'وحدة')}</span><span>{item.occupancy}% {t('occupied', 'مشغولة')}</span></span>
        </Link></li>)}</ul>
        : <div className="site-callout is-quiet"><p>{t('No property matches this search.', 'لا يوجد عقار يطابق هذا البحث.')}</p><button type="button" className="landing-btn landing-btn-secondary" onClick={() => { setQuery(''); setArea(''); }}>{t('Clear Search', 'مسح البحث')}</button></div>}
    </section>
  </SitePage>;
}

export function SamplePropertyPage({ id }: { id: string }) {
  const t = useText();
  const arabic = useArabic();
  const lang = arabic ? 'ar' : 'en';
  const index = sampleProperties.findIndex(property => property.id === id);
  const item = sampleProperties[index];
  const next = sampleProperties[(index + 1) % sampleProperties.length];
  const facts = [
    [t('Location', 'الموقع'), item.area[lang]],
    [t('City', 'المدينة'), t('Dubai', 'دبي')],
    [t('Units', 'الوحدات'), String(item.units)],
    [t('Ledger currency', 'عملة الدفتر'), t('AED', 'درهم إماراتي')],
    [t('Occupancy', 'الإشغال'), `${item.occupancy}%`],
  ];

  return <SitePage arabic={arabic} eyebrow={item.code} title={item.name[lang]} lede={t('A sample property with illustrative figures. It is not for sale or rent.', 'عقار توضيحي بأرقام توضيحية، وليس معروضًا للبيع أو الإيجار.')}>
    <div className="site-split is-even">
      <div className="site-card site-art"><Image src={`/signature-assets/${item.id}.webp`} alt={t(`Model of ${item.name.en}`, `نموذج ${item.name.ar}`)} width={item.width} height={item.height} sizes="(max-width: 900px) 90vw, 34rem" priority /></div>
      <div className="site-card">
        <h2>{t('At a glance', 'نظرة سريعة')}</h2>
        <dl className="site-dl">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <div className="site-meter" aria-hidden="true"><span style={{ inlineSize: `${item.occupancy}%` }} /></div>
        <div className="site-actions">
          <Link href="/add-property" className="landing-btn landing-btn-primary">{t('Add Your Property', 'أضف عقارك')} <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
    <nav className="site-pager" aria-label={t('Properties', 'العقارات')}>
      <Link href="/properties" className="site-more"><ArrowLeft size={16} aria-hidden="true" /> {t('All properties', 'كل العقارات')}</Link>
      <Link href={`/properties/${next.id}`} className="site-more">{next.name[lang]} <ArrowRight size={16} aria-hidden="true" /></Link>
    </nav>
  </SitePage>;
}

/** Owners with an account can publish a listing without waiting for a reply. */
export function OwnerPublish() {
  const t = useText();
  const arabic = useArabic();
  const { account } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    try {
      await request<Listing>('/owner/properties', { method: 'POST', body: { title: fields(data, 'title').trim(), city: fields(data, 'city').trim() } });
      location.assign('/properties');
    } catch (failure) {
      setError(messageOf(failure, arabic));
      setBusy(false);
    }
  }

  if (!account) return <p className="site-status">{t('Already have an account?', 'لديك حساب بالفعل؟')} <Link href="/login">{t('Sign in to publish directly', 'سجّل الدخول للنشر مباشرة')}</Link></p>;
  return <form className="site-publish" onSubmit={submit}>
    <h2>{t('Publish now', 'انشر الآن')}</h2>
    <label>{t('Property title', 'اسم العقار')}<input name="title" maxLength={120} required /></label>
    <label>{t('City', 'المدينة')}<input name="city" autoComplete="address-level2" maxLength={80} required /></label>
    {error && <p role="alert" className="notice error">{error}</p>}
    <button className="landing-btn landing-btn-secondary" disabled={busy}>{busy ? t('Publishing…', 'جارٍ النشر…') : t('Publish Property', 'نشر العقار')}</button>
  </form>;
}
