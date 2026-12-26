'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Bell, BriefcaseBusiness, ClipboardList, FileText, Globe2, Heart, House, LogOut, MapPin,
  PanelLeftClose, Settings, Sparkles, Star, Wrench, X } from 'lucide-react';
import { ApiError, session } from '../shared/session-api';
import { money, statusLabel, tenantApi, type Broker, type Listing, type Overview, type Run, type Statement } from './api';
import { Discovery, EXAMPLES } from './discovery';
import { ConditionPassport, Dashboard, Documents, Feedback, Leasing, MaintenanceOperations, Notifications, Panel, Statements, TenantAccount, TenantBrokers } from './panels';
import { useArabicDomTranslation } from '../shared/arabic';
import { localizedText } from '../shared/arabic';

const items = [
  ['dashboard','Dashboard','لوحة التحكم',House],
  ['discovery','Property Discovery','اكتشاف العقارات',MapPin],
  ['brokers','Property Agents','الوكلاء العقاريون',BriefcaseBusiness],
  ['leasing','Leasing & Onboarding','الإيجار والتسجيل',ClipboardList],
  ['documents','Documents','المستندات',FileText],
  ['wishlist','Wishlist & Reservations','المفضلة والحجوزات',Heart],
  ['maintenance','Property Maintenance & Vendors','الصيانة ومورّدو العقارات',Wrench],
  ['condition','Condition Passport','سجل حالة العقار',ClipboardList],
  ['feedback','Feedback','التقييمات',Star],
  ['notices','Notifications','الإشعارات',Bell],
  ['account','Account & Security','Account & Security',Settings],
] as const;

type Bundle = {overview:Overview; listings:Listing[]; brokers:Broker[]; statement:Statement|null};
async function load():Promise<Bundle> {
  const overview=await tenantApi.overview();
  const [listings,brokers,statement]=await Promise.all([
    tenantApi.listings(),tenantApi.brokers(),
    overview.lease?tenantApi.statement(new Date().getFullYear(),'').catch(()=>null):Promise.resolve(null),
  ]);
  return {overview,listings,brokers,statement};
}

export default function TenantWorkspace() {
  const [data,setData]=useState<Bundle|null>(null);
  const [page,setPage]=useState('dashboard');
  const [loading,setLoading]=useState(true);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [pending,setPending]=useState(false);
  const busy=useRef(false);
  const [collapsed,setCollapsed]=useState(false);
  const [rtl,setRtl]=useState(false);
  const [assistant,setAssistant]=useState(false);
  const [discoveryQuery,setDiscoveryQuery]=useState('');
  const [reservationFilter,setReservationFilter]=useState<'all'|'active'|'ended'>('all');
  const [clock,setClock]=useState(Date.now());
  const assistantPanel=useRef<HTMLDialogElement>(null);
  useArabicDomTranslation(rtl);

  useEffect(()=>{
    let mounted=true;
    load().then(result=>{if(mounted)setData(result);}).catch(failure=>{
      if (mounted&&(!(failure instanceof ApiError)||![401,403].includes(failure.status))) setError(failure.message);
    }).finally(()=>{if(mounted)setLoading(false);});
    return ()=>{mounted=false;};
  },[]);

  useEffect(()=>{
    const update=()=>{
      const hash=window.location.hash.slice(1);
      setPage(items.some(item=>item[0]===hash)?hash:'dashboard');
    };
    update();
    window.addEventListener('hashchange',update);
    return ()=>window.removeEventListener('hashchange',update);
  },[]);
  useEffect(()=>{
    if(assistant&&!assistantPanel.current?.open) assistantPanel.current?.showModal();
  },[assistant]);
  useEffect(()=>{
    document.documentElement.lang=rtl?'ar':'en';
    document.documentElement.dir=rtl?'rtl':'ltr';
    document.body.dataset.language=rtl?'ar':'en';
    window.localStorage.setItem('kaizen-language',rtl?'ar':'en');
  },[rtl]);
  useEffect(()=>{
    setRtl(window.localStorage.getItem('kaizen-language')==='ar');
  },[]);
  useEffect(()=>{const timer=window.setInterval(()=>setClock(Date.now()),30000);return ()=>window.clearInterval(timer);},[]);

  const go=useCallback((next:string)=>{
    window.history.pushState(null,'','#'+next);
    setPage(next);
    window.scrollTo(0,0);
  },[]);

  const run: Run=async (action,success)=>{
    if (busy.current) return false;
    busy.current=true;setPending(true);setError('');setMessage('');
    try {
      await action();
      setData(await load());setMessage(success);
      return true;
    } catch(failure) {
      if (failure instanceof ApiError&&[401,403].includes(failure.status)) setData(null);
      setError(failure instanceof Error?failure.message:'The request could not be completed.');
      return false;
    } finally {busy.current=false;setPending(false);}
  };

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    void run(()=>session.login(String(fields.get('username')),String(fields.get('password'))),'');
  }

  async function logout() {
    if (busy.current) return;
    busy.current=true;setPending(true);setError('');
    try { await session.logout();setData(null);setMessage('');setAssistant(false); }
    catch(failure) { setError((failure as Error).message); }
    finally {busy.current=false;setPending(false);}
  }

  if (loading) return <main className="tn-signin" aria-busy="true">Loading Tenant workspace…</main>;
  if (!data) return <main className="tn-signin"><section className="tn-panel">
    <small>Kaizen · Tenant</small><h1>Tenant sign in</h1>
    <form className="tn-form" onSubmit={login}><label>Username<input name="username" defaultValue="tariq" autoComplete="username" required/></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
      <button className="primary" disabled={pending}>Sign in</button></form>
    {error&&<p role="alert">{error}</p>}
  </section></main>;

  const {overview,listings,brokers,statement}=data;
  const current=items.find(item=>item[0]===page)??items[0];
  const unread=overview.notices.filter(notice=>!notice.seen).length;
  const copy=(en:string,ar:string)=>rtl?ar:en;
  const dataText=(value:string)=>localizedText(value,rtl);
  const activeReservations=overview.reservations.filter(row=>row.status==='HELD');
  const endedReservations=overview.reservations.filter(row=>row.status!=='HELD');
  const expiringReservations=activeReservations.filter(row=>Date.parse(row.expiresAt)-Date.now()<24*60*60*1000);
  const visibleReservations=reservationFilter==='active'?activeReservations:reservationFilter==='ended'?endedReservations:overview.reservations;
  const timeRemaining=(value:string)=>{const ms=Date.parse(value)-clock;if(ms<=0)return 'Expired';const hours=Math.floor(ms/3600000);return hours<24?`${hours}h ${Math.floor((ms%3600000)/60000)}m remaining`:`${Math.floor(hours/24)}d ${hours%24}h remaining`;};
  let content;

  switch(page) {
    case 'discovery':
      content=<Discovery key={discoveryQuery} listings={listings} references={overview.references} viewings={overview.viewings} run={run} initialQuery={discoveryQuery}/>;
      break;
    case 'brokers': content=<TenantBrokers brokers={brokers}/>;
      break;
    case 'leasing': content=<Leasing data={overview} go={go}/>;break;
    case 'statements':
      content=overview.lease?<Statements lease={overview.lease}/>:<Panel title="Statements"><p>Statements appear after tenancy activation.</p></Panel>;
      break;
    case 'documents': content=<div className="tn-two">
      <Documents documents={overview.documents}/>
      {overview.lease
        ? <Statements lease={overview.lease}/>
        : <Panel title="Statements"><p>Statements appear after tenancy activation.</p></Panel>}
    </div>;break;
    case 'wishlist': content=<><div className="tn-reservation-summary"><div><small>Shortlisted homes</small><strong>{listings.filter(row=>row.saved).length}</strong><span>Saved for later</span></div><div><small>Active holds</small><strong>{activeReservations.length}</strong><span>{expiringReservations.length?'Expiring within 24 hours':'No urgent expiry'}</span></div><div><small>Applications</small><strong>{overview.reservations.filter(row=>row.applicationSubmitted).length}</strong><span>Submitted to leasing</span></div></div><div className="tn-two">
      <Panel title={`Wishlist (${listings.filter(row=>row.saved).length})`}>{listings.filter(row=>row.saved).map(row=><article className="tn-row tn-wishlist-card" key={row.id}>
        <h3>{row.title}</h3><p>{row.area} · {money(row.currency,row.rent,0)}/mo</p><div className="tn-actions">
          <button disabled={row.held||pending} onClick={()=>void run(()=>tenantApi.reserve(row.id),'48-hour reservation created.')}>{row.held?'On hold':'Reserve unit'}</button>
          <button disabled={pending} onClick={()=>void run(()=>tenantApi.save(row.id,false),'Removed from wishlist.')}>Remove</button></div>
      </article>)}{!listings.some(row=>row.saved)&&<div className="tn-empty-action"><p>Your saved homes will appear here.</p><button onClick={()=>go('discovery')}>Discover homes</button></div>}</Panel>
      <Panel title={`Reservations (${overview.reservations.length})`}><div className="tn-reservation-filters"><button className={reservationFilter==='all'?'active':''} onClick={()=>setReservationFilter('all')}>All <strong>{overview.reservations.length}</strong></button><button className={reservationFilter==='active'?'active':''} onClick={()=>setReservationFilter('active')}>Active <strong>{activeReservations.length}</strong></button><button className={reservationFilter==='ended'?'active':''} onClick={()=>setReservationFilter('ended')}>Ended <strong>{endedReservations.length}</strong></button></div><div className="tn-reservation-list">{visibleReservations.map(row=><article className={'tn-row '+(row.status!=='HELD'?'tn-reservation-ended':'')} key={row.id}>
        <div className="tn-spread"><div><h3>{row.title}</h3><p>{row.code} · {row.status==='HELD'?'Hold until':'Reservation ended'} {new Date(row.expiresAt).toLocaleString()}</p></div><span className={'tn-pill '+(row.status==='HELD'?'tn-amber':'')}>{statusLabel(row.status)}</span></div>
        {row.status==='HELD'&&<div className={'tn-countdown '+(Date.parse(row.expiresAt)-clock<24*60*60*1000?'urgent':'')}><span>Reservation window</span><strong>{timeRemaining(row.expiresAt)}</strong></div>}
        {row.applicationSubmitted&&<span className="tn-pill">Application submitted</span>}
        {row.status==='HELD'&&<div className="tn-actions">
          {!row.applicationSubmitted&&<button className="primary" disabled={pending}
            onClick={()=>void run(()=>tenantApi.apply(row.id),'Lease application submitted.')}>Apply for lease</button>}
          <button disabled={pending} onClick={()=>void run(()=>tenantApi.cancel(row.id),'Reservation cancelled.')}>Cancel hold</button>
        </div>}
      </article>)}</div>{!visibleReservations.length&&<div className="tn-empty-action"><p>{reservationFilter==='ended'?'No ended reservations.':'You have no reservation holds.'}</p><button onClick={()=>go('discovery')}>Find a home</button></div>}</Panel>
      </div></>;break;
    case 'maintenance': content=<MaintenanceOperations data={overview} run={run}/>;break;
    case 'condition': content=<ConditionPassport conditions={overview.conditions} tickets={overview.tickets} run={run}/>;break;
    case 'feedback': content=<Feedback data={overview} run={run}/>;break;
    case 'notices': content=<Notifications data={overview} run={run} go={go} rtl={rtl}/>;break;
    case 'account': content=<TenantAccount data={overview} run={run} signOut={()=>void logout()}/>;break;
    default: content=<Dashboard data={overview} statement={statement} go={go}/>;
  }

  return <div className={'tn-app '+(collapsed?'tn-collapsed':'')} dir={rtl?'rtl':'ltr'} lang={rtl?'ar':'en'}>
    <a className="tn-skip-link" href="#tenant-main-content">Skip to main content</a>
    <aside className="tn-sidebar">
      <div className="tn-brand"><div><strong>Kaizen</strong><small>{copy('Tenant','المستأجر')}</small></div>
        <button aria-label="Toggle sidebar width" onClick={()=>setCollapsed(x=>!x)}><PanelLeftClose size={16}/></button></div>
      <nav aria-label="Tenant navigation">
        {items.map(([key,label,translation,Icon])=><button key={key} title={copy(label,translation)} aria-label={copy(label,translation)}
          aria-current={page===key?'page':undefined} onClick={()=>{if(key==='discovery')setDiscoveryQuery('');go(key);}}>
          <Icon size={16}/><span>{copy(label,translation)}</span>{key==='notices'&&unread>0&&<small className="tn-nav-count">{unread}</small>}</button>)}
      </nav>
      <div className="tn-account"><strong>{overview.profile.displayName}</strong><small>{overview.profile.email}</small>
        <button aria-label={copy('Sign Out','تسجيل الخروج')} onClick={()=>void logout()} disabled={pending}><LogOut size={14}/><span>{copy('Sign Out','تسجيل الخروج')}</span></button></div>
    </aside>
    <div className="tn-body">
      <header className="tn-topbar"><div>{copy('Tenant','المستأجر')} / <strong>{copy(current[1],current[2])}</strong></div>
        <div className="tn-actions"><span className="tn-role">{copy('Role: Tenant','الدور: المستأجر')}</span>
          <button onClick={()=>setAssistant(true)}><Sparkles size={15}/> {copy('AI Assistant','المساعد الذكي')}</button>
          <button className="tn-bell" aria-label={copy('Notifications','الإشعارات')} onClick={()=>go('notices')}><Bell size={16}/>{unread>0&&<small>{unread}</small>}</button>
          <button onClick={()=>setRtl(x=>!x)}><Globe2 size={14}/> {copy('العربية','English')}</button>
        </div>
      </header>
      <nav className="tn-mobile-nav" aria-label="Tenant quick navigation">
        {items.map(([key,label,translation,Icon])=><button key={key} aria-current={page===key?'page':undefined} onClick={()=>{if(key==='discovery')setDiscoveryQuery('');go(key);}}><Icon size={15}/><span>{copy(label,translation)}</span>{key==='notices'&&unread>0&&<small>{unread}</small>}</button>)}
      </nav>
      <main id="tenant-main-content" className="tn-main" aria-busy={pending} tabIndex={-1}>
        {pending&&<div className="tn-sync-status tn-main-sync" role="status"><span className="tn-spinner"/> Syncing your workspace</div>}
        {error&&<p role="alert" className="tn-feedback">{error}</p>}
        {message&&<p role="status" className="tn-feedback">{message}</p>}
        {content}
      </main>
    </div>
    {assistant&&<dialog className="tn-assistant" ref={assistantPanel} onCancel={()=>setAssistant(false)} aria-labelledby="tn-assistant-title">
      <div className="tn-spread"><h2 id="tn-assistant-title"><Sparkles size={17}/> Tenant Assistant</h2><button aria-label="Close assistant" onClick={()=>setAssistant(false)}><X size={17}/></button></div>
      <p>Use guided search to find a home or open details from your tenancy.</p>
      {EXAMPLES.map(example=><button key={example} onClick={()=>{setDiscoveryQuery(example);go('discovery');setAssistant(false);}}>{example}</button>)}
      {overview.lease&&<p>{overview.lease.residence} · Lease expires {overview.lease.endOn} · {money(overview.lease.currency,overview.lease.monthlyRent)}/mo</p>}
      <button onClick={()=>{go('maintenance');setAssistant(false);}}>Open maintenance requests</button>
    </dialog>}
  </div>;
}
