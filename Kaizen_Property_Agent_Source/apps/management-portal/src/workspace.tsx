'use client';

import { useCallback,useEffect,useRef,useState,type FormEvent } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, Bell, Building2, CalendarDays, ChartNoAxesCombined, ClipboardList, Clock3, FileText, Globe2, House,
  ImagePlus, LayoutDashboard, LockKeyhole, LogOut, Map, PanelLeftClose, ShieldCheck, Sparkles, UsersRound, Wrench } from 'lucide-react';
import { api,ApiError,label,money,type DraftMode,type Kind,type MaintenanceVendor,type Run } from './api';
import Explorer from './explorer';
import Assistant from './assistant';
import { BuildingHealth } from './building-health';
import { Directory } from './directory';
import { Portfolio,Vacancy } from './portfolio';
import { Badge,WorkflowPage,WorkTable } from './workflows';
import { NotificationsCenter } from './notifications';
import { useArabicDomTranslation } from './shared/arabic';
import { localizedText } from './shared/arabic';

const pages=[
  ['dashboard','Dashboard','لوحة التحكم',LayoutDashboard],
  ['explorer','Property Explorer','مستكشف العقارات',Map],
  ['directory','Broker Directory','دليل الوسطاء',UsersRound],
  ['properties','Properties','العقارات',Building2],
  ['leasing','Leasing & Onboarding','التأجير وتهيئة المستأجر',ClipboardList],
  ['vacancy','Vacancy Reduction','تقليل الشواغر',ChartNoAxesCombined],
  ['maintenance','Property Maintenance & Vendors','الصيانة ومورّدو العقارات',Wrench],
  ['documents','Documents','المستندات',FileText],
  ['health','Building Health','حالة المباني',Activity],
  ['crm','CRM Pipeline','إدارة العملاء',UsersRound],
  ['notifications','Notifications','الإشعارات',Bell],
] as const;
type Page=typeof pages[number][0];

async function load() {
  const me=await api.me();
  const vendorRequest: Promise<{vendors:MaintenanceVendor[];available:boolean}>=api.vendors()
    .then(vendors=>({vendors,available:true}))
    .catch(failure=>{
      // Keep the workspace usable, but preserve the reason instead of showing a false zero count.
      if (failure instanceof ApiError && [404,500].includes(failure.status)) return {vendors:[],available:false};
      throw failure;
    });
  const [dashboard,properties,units,work,brokers,vendorResult,notices,profilePhoto,contactRequests]=await Promise.all([
    api.dashboard(),api.properties(),api.units(),api.work(),api.brokers(),vendorRequest,api.notifications(),
    api.profilePhoto().catch(failure => {
      if(failure instanceof ApiError && failure.status===404) return {hasPhoto:false as const,visibility:'PRIVATE' as const,adminConsent:false};
      throw failure;
    }),
    api.contactRequests().catch(failure => {
      // The contact inbox is optional for the initial workspace load. Keep the
      // rest of the agent dashboard usable if its integration is unavailable.
      if (failure instanceof ApiError && failure.status >= 500) return [];
      throw failure;
    }),
  ]);
  return {me,dashboard,properties,units,work,brokers,vendors:vendorResult.vendors,vendorDirectoryAvailable:vendorResult.available,notices,contactRequests,profilePhoto};
}
type Data=Awaited<ReturnType<typeof load>>;
export default function Workspace() {
  const [data,setData]=useState<Data>();
  const [page,setPage]=useState<Page>('dashboard');
  const [leasingTab,setLeasingTab]=useState<Kind>('LISTING');
  const [selected,setSelected]=useState<string>();
  const [assistant,setAssistant]=useState<DraftMode>();
  const [collapsed,setCollapsed]=useState(false);
  const [arabic,setArabic]=useState(false);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const writing=useRef(false);
  useArabicDomTranslation(arabic);

  const refresh=useCallback(async()=>{
    try { setData(await load()); return true; }
    catch(failure) {
      if (failure instanceof ApiError&&failure.status===401) setData(undefined);
      else throw failure;
      return false;
    }
  },[]);
  useEffect(()=>{
    void refresh().catch(failure=>setError(failure.message)).finally(()=>setLoading(false));
  },[refresh]);
  useEffect(()=>{
    const change=()=>{
      const next=location.hash.slice(1);
      if(pages.some(item=>item[0]===next)) setPage(next as Page);
    };
    change();window.addEventListener('hashchange',change);
    return ()=>window.removeEventListener('hashchange',change);
  },[]);
  useEffect(()=>{
    document.documentElement.lang=arabic?'ar':'en';
    document.documentElement.dir=arabic?'rtl':'ltr';
    document.body.dataset.language=arabic?'ar':'en';
    window.localStorage.setItem('kaizen-language',arabic?'ar':'en');
  },[arabic]);

  useEffect(()=>{
    setArabic(window.localStorage.getItem('kaizen-language')==='ar');
  },[]);

  function go(next:Page, tab:Kind='LISTING') {
    if(next==='leasing') setLeasingTab(tab);
    setPage(next); location.hash=next; window.scrollTo({top:0});
  }


  const run:Run=async(action,success)=>{
    if(writing.current) return false;
    writing.current=true;setBusy(true);setError('');setNotice('');
    try {
      await action();
      if(!await refresh()) return false;
      setNotice(success);
      return true;
    } catch(failure) {
      setError(failure instanceof Error?failure.message:'Action failed.');
      if(failure instanceof ApiError&&(failure.status===401||failure.status===409)) await refresh().catch(()=>undefined);
      return false;
    } finally { writing.current=false;setBusy(false); }
  };

  async function signIn(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    setBusy(true);setError('');
    try {
      await api.login(String(form.get('username')),String(form.get('password')));
      await refresh();
    } catch(failure) {
      if(failure instanceof ApiError&&failure.status===401) setError('Check your username and local demo password.');
      else if(failure instanceof ApiError&&failure.status===403) {
        await api.logout().catch(()=>undefined);
        setError('Sign in with a Property Agent account.');
      } else setError(failure instanceof Error?failure.message:'Sign-in failed.');
    } finally {setBusy(false);}
  }

  async function signOut() {
    if(writing.current) return;
    setBusy(true);
    try { await api.logout();setData(undefined);setAssistant(undefined);setSelected(undefined);setNotice('');go('dashboard'); }
    catch(failure) { setError(failure instanceof Error?failure.message:'Sign-out failed.'); }
    finally {setBusy(false);}
  }

  if (!data) return <main className="login-shell"><section className="panel login-panel">
    <div className="asset-icon"><House size={25}/></div><h1>Kaizen Property Agent</h1>
    <p>Sign in to your assigned portfolio, leasing pipeline and map.</p>
    {error&&<p className="flash error" role="alert">{error}</p>}
    {loading?<p role="status">Checking session…</p>:<form onSubmit={signIn}>
      <label>Username<input name="username" autoComplete="username" defaultValue="shriya" required/></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
      <button className="primary" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
    </form>}
  </section></main>;

  const {properties,units,work,me,brokers,vendors,vendorDirectoryAvailable,dashboard,notices,contactRequests,profilePhoto}=data;
  const selectedPage=pages.find(item=>item[0]===page)??pages[0];
  const title=arabic?selectedPage[2]:selectedPage[1];
  const unread=notices.filter(item=>!item.read).length;
  const dataText=(value:string)=>localizedText(value,arabic);
  const workflowProps={properties,units,work,run};
  const openProperty=(id:string)=>{ setSelected(id);go('properties'); };
  const status=notice||error;
  const panel=()=>{
    switch(page) {
      case 'dashboard': {
        const metrics=[
          ['Assigned properties',dashboard.properties,'properties'],
          ['Assigned units',dashboard.units,'properties'],
          ['Active owner mandates',dashboard.activeMandates,'directory'],
          ['Active enquiries',dashboard.activeEnquiries,'leasing','ENQUIRY'],
          ['Expiring leases',dashboard.expiringLeases,'leasing','LEASE'],
        ] as const;
        return <>
          <div className="section-actions inline between"><p className="intro">{arabic?'إدارة المحفظة والتأجير المخصصين لك':'Assigned portfolio, owner mandates and leasing activity.'}</p>
            <button className="primary" onClick={()=>go('explorer')}>{arabic?'فتح خريطة العقارات':'Open property map'}</button></div>
          <div className="tile-grid metrics">{metrics.map(([name,value,target,tab])=><button key={name} className="metric panel" onClick={()=>go(target,tab)}><small>{name}</small><strong>{value??0}</strong></button>)}</div>
          <div className="agent-dashboard-grid">
            <section className="panel agent-profile-card">
              <div className="agent-photo-row"><div className="agent-avatar">{profilePhoto.hasPhoto?<img src={`/api/v1/agent/profile-photo/image?v=${profilePhoto.updatedAt??''}`} alt="Agent profile"/>:<span>{(me.broker?.displayName??'A').split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</span>}</div><div className="agent-photo-copy"><strong>Profile photo</strong><small>Private until approved</small></div><span className={'badge '+(profilePhoto.visibility==='PUBLIC'?'green':profilePhoto.visibility==='PENDING_APPROVAL'?'gold':'')}>{profilePhoto.visibility==='PUBLIC'?'Public':profilePhoto.visibility==='PENDING_APPROVAL'?'Awaiting approval':'Private'}</span></div>
              <div className="agent-photo-actions"><label className="photo-upload"><ImagePlus size={15}/> {profilePhoto.hasPhoto?'Replace photo':'Add profile photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void run(()=>api.uploadProfilePhoto(file),'Profile photo uploaded privately.');}}/></label>{profilePhoto.hasPhoto&&profilePhoto.visibility==='PRIVATE'&&<button onClick={()=>void run(()=>api.requestProfilePhotoApproval(),'Photo approval requested from Company Admin.')}>Request approval</button>}{profilePhoto.visibility==='PENDING_APPROVAL'&&<small className="consent-status"><ShieldCheck size={13}/> Company Admin review pending</small>}</div>
              <div className="agent-photo-consent"><LockKeyhole size={14}/> Public display requires Company Admin approval. New uploads remain private by default.</div>
              <div className="inline between"><div><small>{arabic?'ملف الوكيل':'Agent profile'}</small><h2>{me.broker?.displayName??'—'}</h2></div>
                <Badge value={me.broker?.verified?'VERIFIED':'PENDING'}/></div>
              <p>{me.broker?.agency??'—'} · {me.broker?.brokerage??'—'}</p>
              <div className="agent-detail-list"><span>{arabic?'السوق':'Market'}<strong>{me.broker?.market??'—'}</strong></span>
                <span>{arabic?'رقم الترخيص':'Licence'}<strong>{me.broker?.licenceNo??'—'}</strong></span>
                <span>{arabic?'انتهاء الترخيص':'Licence expiry'}<strong>{me.broker?.licenceExpires??'—'}</strong></span>
                <span>{arabic?'إدارة علاقات العملاء':'CRM access'}<strong>{me.crmEnabled?'Enabled':'Restricted'}</strong></span></div>
            </section>
            <section className="panel"><div className="inline between"><h2>{arabic?'صحة المحفظة':'Portfolio health'}</h2><button className="text-button" onClick={()=>go('properties')}>{arabic?'عرض العقارات':'View properties'}</button></div>
              <div className="agent-health-grid"><span>{arabic?'المشغولة':'Occupied'}<strong>{dashboard.occupied??0}</strong></span><span>{arabic?'الشاغرة':'Vacant'}<strong>{dashboard.vacancies??0}</strong></span>
                <span>{arabic?'نسبة الإشغال':'Occupancy rate'}<strong>{dashboard.units?Math.round(((dashboard.occupied??0)/dashboard.units)*100)+'%':'0%'}</strong></span><span>{arabic?'طلبات الصيانة':'Maintenance'}<strong>{dashboard.maintenance?.length??0}</strong></span></div></section>
            <section className="panel"><div className="inline between"><h2>{arabic?'أولويات اليوم':'Today’s priorities'}</h2><button className="text-button" onClick={()=>go('notifications')}>{arabic?'كل التنبيهات':'All alerts'}</button></div>
              {(() => { const due=[...(dashboard.pipeline??[]),...(dashboard.maintenance??[])].filter(row=>row.dueOn&&Date.parse(row.dueOn)<Date.now()&&row.status!=='COMPLETED').slice(0,4); return due.length?<div className="agent-priority-list">{due.map(row=><button key={row.id} onClick={()=>go(row.kind==='WORK_ORDER'?'maintenance':'leasing')}><strong>{dataText(String(row.title))}</strong><small>{arabic?'متأخر':'Overdue'} · {row.dueOn}</small></button>)}</div>:<p className="empty">{arabic?'لا توجد مهام متأخرة':'No overdue tasks.'}</p>; })()}</section>
            <section className="panel"><div className="inline between"><h2>{arabic?'إجراءات سريعة':'Quick actions'}</h2></div><div className="agent-quick-actions">
              <button onClick={()=>go('leasing','ENQUIRY')}>{arabic?'إضافة استفسار':'Add enquiry'}</button><button onClick={()=>go('leasing','VIEWING')}>{arabic?'جدولة معاينة':'Schedule viewing'}</button>
              <button onClick={()=>go('leasing','OFFER')}>{arabic?'إنشاء عرض':'Create offer'}</button><button onClick={()=>go('maintenance')}>{arabic?'طلب صيانة':'Maintenance'}</button><button onClick={()=>go('explorer')}>{arabic?'فتح الخريطة':'Open map'}</button></div></section>
          </div>
          {(() => {
            const allWork=[...(dashboard.pipeline??[]),...(dashboard.maintenance??[])];
            const overdue=allWork.filter(row=>row.dueOn&&Date.parse(row.dueOn)<Date.now()&&row.status!=='COMPLETED');
            const dueSoon=allWork.filter(row=>row.dueOn&&Date.parse(row.dueOn)>=Date.now()&&Date.parse(row.dueOn)<=Date.now()+30*86400000&&row.status!=='COMPLETED');
            const openMaintenance=(dashboard.maintenance??[]).filter(row=>row.status!=='COMPLETED').length;
            const stageCounts=['ENQUIRY','VIEWING','OFFER','ONBOARDING'].map(kind=>({kind,count:allWork.filter(row=>row.kind===kind).length}));
            const recent=allWork.filter(row=>row.updatedAt).sort((a,b)=>Date.parse(String(b.updatedAt))-Date.parse(String(a.updatedAt))).slice(0,4);
            const occupancy=dashboard.units?Math.round(((dashboard.occupied??0)/dashboard.units)*100):0;
            return <>
              <section className="panel agent-command-center">
                <div className="inline between agent-command-heading"><div><h2>Action center</h2><p>Focus your day on the records that need a decision.</p></div><span className={'badge '+(overdue.length?'red':'green')}>{overdue.length?'Attention required':'Portfolio on track'}</span></div>
                <div className="agent-command-grid">
                  <button className={overdue.length?'command-card danger':'command-card'} onClick={()=>go('notifications')}><AlertTriangle size={18}/><span><strong>{overdue.length}</strong><small>Overdue actions</small></span><ArrowUpRight size={15}/></button>
                  <button className="command-card" onClick={()=>go('leasing','LEASE')}><CalendarDays size={18}/><span><strong>{dashboard.expiringLeases??0}</strong><small>Leases expiring soon</small></span><ArrowUpRight size={15}/></button>
                  <button className="command-card" onClick={()=>go('maintenance')}><Wrench size={18}/><span><strong>{openMaintenance}</strong><small>Open maintenance items</small></span><ArrowUpRight size={15}/></button>
                  <button className="command-card" onClick={()=>go('leasing')}><Clock3 size={18}/><span><strong>{dueSoon.length}</strong><small>Due in next 30 days</small></span><ArrowUpRight size={15}/></button>
                </div>
              </section>
              <div className="dashboard-insights">
                <section className="panel insight-panel"><div className="inline between"><div><h2>Leasing pipeline</h2><p>Current work by stage</p></div><button className="text-button" onClick={()=>go('leasing')}>Open pipeline</button></div><div className="pipeline-bars">{stageCounts.map(stage=><button key={stage.kind} onClick={()=>go('leasing',stage.kind as Kind)}><span>{label(stage.kind)}</span><strong>{stage.count}</strong><i><em style={{width:`${Math.max(8,Math.min(100,stage.count*18))}%`}}/></i></button>)}</div></section>
                <section className="panel insight-panel"><div className="inline between"><div><h2>Portfolio pulse</h2><p>Fast health check across assigned units</p></div><button className="text-button" onClick={()=>go('properties')}>View details</button></div><div className="pulse-summary"><div className="pulse-ring" style={{background:`conic-gradient(#2b8a67 ${occupancy}%,#e7edf2 0)`}}><strong>{occupancy}%</strong><small>occupied</small></div><div className="pulse-stats"><span><b>{dashboard.vacancies??0}</b> vacant units</span><span><b>{openMaintenance}</b> maintenance open</span><span><b>{dashboard.activeMandates??0}</b> active mandates</span></div></div></section>
                <section className="panel insight-panel"><div className="inline between"><div><h2>Recent activity</h2><p>Latest changes in your portfolio</p></div><button className="text-button" onClick={()=>go('notifications')}>View all</button></div>{recent.length?<div className="activity-list">{recent.map(row=><button key={row.id} onClick={()=>go(row.kind==='WORK_ORDER'?'maintenance':'leasing')}><span className="activity-dot"/><span><strong>{dataText(String(row.title))}</strong><small>{label(row.kind)} · {row.status}</small></span><ArrowUpRight size={14}/></button>)}</div>:<p className="empty">No recent activity.</p>}</section>
              </div>
            </>;
          })()}
          <div className="dashboard-columns">
            <section><h2>Enquiry & viewing pipeline</h2><WorkTable rows={dashboard.pipeline??[]} run={run}/></section>
            <section><h2>Coordinated maintenance</h2><WorkTable rows={dashboard.maintenance??[]} run={run}/></section>
          </div>
          <section className="panel form-panel assistant-panel"><div className="inline"><Sparkles size={20}/><h2>Property Agent AI Assistant</h2></div>
            <p>Prepare listing copy, follow-ups and updates for assigned records.</p>
            <div className="inline">
              <button onClick={()=>setAssistant('LISTING')}>Listing drafter</button>
              <button onClick={()=>setAssistant('ENQUIRY_SUMMARY')}>Enquiry summary</button>
              <button onClick={()=>setAssistant('VIEWING_CHECKLIST')}>Viewing checklist</button>
              <button onClick={()=>setAssistant('EXPIRY_FOLLOW_UP')}>Expiry follow-up</button>
              <button onClick={()=>setAssistant('OWNER_UPDATE')}>Owner update draft</button>
            </div>
          </section>
        </>;
      }
      case 'explorer': return <Explorer properties={properties} units={units} run={run} openProperty={openProperty}/>;
      case 'directory': return <><Directory brokers={brokers} me={me} run={run} arabic={arabic}/><h2 id="owner-mandates">{arabic?'تفويضات المالكين':'Owner mandates'}</h2>
        <WorkflowPage key={page} tabs={['MANDATE']} {...workflowProps}/></>;
      case 'properties': return <Portfolio properties={properties} units={units} selected={selected} select={setSelected} run={run}/>;
      case 'leasing': return <WorkflowPage key={page+leasingTab} initial={leasingTab} tabs={['LISTING','ENQUIRY','VIEWING','OFFER','ONBOARDING','LEASE']}
        creatable={['LISTING','ENQUIRY','VIEWING','OFFER','ONBOARDING']} {...workflowProps}/>;
      case 'vacancy': return <Vacancy {...workflowProps} assistant={()=>setAssistant('VACANCY_ACTIONS')}/>;
      case 'maintenance': return <WorkflowPage key={page} tabs={['WORK_ORDER','CONDITION']} vendors={vendors} vendorDirectoryAvailable={vendorDirectoryAvailable} {...workflowProps}
        summary="Coordinate property maintenance work orders, review verified maintenance vendors, and track owner approvals through final closure."/>;
      case 'documents': return <WorkflowPage key={page} tabs={['DOCUMENT','FINANCE']} tabLabels={{DOCUMENT:arabic?'المستندات':'Documents',FINANCE:arabic?'كشوف الحساب':'Statements'}} creatable={['DOCUMENT']} {...workflowProps}
        summary="Control approved document references and review assigned-property statements with clear ownership, expiry visibility and audit history."/>;
      case 'health': return <BuildingHealth properties={properties} units={units} work={work} open={go}/>;
      
      case 'crm': return me.crmEnabled ? <WorkflowPage key={page} tabs={['ENQUIRY','VIEWING','OFFER']} creatable={['ENQUIRY','VIEWING','OFFER']} {...workflowProps}/>
        : <p className="panel empty">Company Admin controls access to the optional CRM workspace.</p>;
      case 'notifications': return <NotificationsCenter notices={notices} contactRequests={contactRequests} run={run} dataText={dataText} open={go}/>;
    }
  };

  return <div className={'workspace '+(collapsed?'collapsed':'')} dir={arabic?'rtl':'ltr'} lang={arabic?'ar':'en'}>
    <a className="skip" href="#main-workspace">Skip to workspace</a>
    <aside>
      <div className="brand"><div><strong>Kaizen</strong><small>{arabic?'وكيل عقاري':'Property Agent'}</small></div>
        <button className="icon-button" aria-label="Toggle sidebar width" onClick={()=>setCollapsed(!collapsed)}><PanelLeftClose size={17}/></button></div>
      <nav aria-label={arabic?'التنقل':'Workspace'}>
        {pages.filter(item=>item[0]!=='crm'||me.crmEnabled).map(([key,en,ar,Icon])=>
          <button key={key} title={arabic?ar:en} aria-label={arabic?ar:en} aria-current={page===key?'page':undefined} onClick={()=>go(key)}><Icon size={17}/><span>{arabic?ar:en}</span></button>)}
      </nav>
      <div className="account"><strong>{me.broker?.displayName}</strong><small>{me.broker?.agency}</small>
        <button aria-label={arabic?'تسجيل الخروج':'Sign out'} title="Sign out" disabled={busy} onClick={signOut}><LogOut size={16}/> <span>{arabic?'تسجيل الخروج':'Sign out'}</span></button></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="breadcrumb">{arabic?'وكيل عقاري':'Property Agent'} / <strong>{title}</strong></div>
        <div className="inline compact">
          <button onClick={()=>setAssistant('LISTING')}><Sparkles size={17}/> {arabic?'المساعد الذكي':'AI Assistant'}</button>
          <button className="icon-button" onClick={()=>go('notifications')} aria-label={unread+' unread notifications'}><Bell size={17}/>{unread>0&&<span className="count">{unread}</span>}</button>
          <button onClick={()=>setArabic(!arabic)}><Globe2 size={15}/> {arabic?'English':'العربية'}</button>
        </div>
      </header>
      <main id="main-workspace" tabIndex={-1} aria-busy={busy}>
        <h1>{page==='dashboard'&&!arabic?'Property Agent Workspace':title}</h1>
        {status&&<div className={'flash '+(error?'error':'')} role={error?'alert':'status'}>{status}
          <button className="text-button" onClick={()=>{setError('');setNotice('');}}>Dismiss</button></div>}
        {panel()}
      </main>
    </div>
    {assistant&&<Assistant key={assistant} defaultMode={assistant} properties={properties} units={units} work={work} close={()=>setAssistant(undefined)}/>}
  </div>;
}
