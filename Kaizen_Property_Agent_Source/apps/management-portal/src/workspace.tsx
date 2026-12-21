'use client';

import { useCallback,useEffect,useRef,useState,type FormEvent } from 'react';
import { Activity, Bell, Building2, ChartNoAxesCombined, ClipboardList, FileText, Globe2, House,
  LayoutDashboard, LogOut, Map, PanelLeftClose, Scale, Sparkles, UsersRound, Wrench } from 'lucide-react';
import { api,ApiError,label,money,type DraftMode,type Kind,type Run } from './api';
import Explorer from './explorer';
import Assistant from './assistant';
import { Directory } from './directory';
import { Portfolio,Vacancy } from './portfolio';
import { Badge,WorkflowPage,WorkTable } from './workflows';

const landingOrigin=process.env.NEXT_PUBLIC_LANDING_ORIGIN||'http://127.0.0.1:3100';

const pages=[
  ['dashboard','Dashboard','لوحة التحكم',LayoutDashboard],
  ['explorer','Property Explorer','مستكشف العقارات',Map],
  ['directory','Broker Directory','دليل الوسطاء',UsersRound],
  ['properties','Properties','العقارات',Building2],
  ['leasing','Leasing & Onboarding','التأجير وتهيئة المستأجر',ClipboardList],
  ['vacancy','Vacancy Reduction','تقليل الشواغر',ChartNoAxesCombined],
  ['maintenance','Maintenance & Vendors','الصيانة والموردون',Wrench],
  ['financials','Financials & Profitability','المالية والربحية',ChartNoAxesCombined],
  ['documents','Documents','المستندات',FileText],
  ['health','Building Health','حالة المباني',Activity],
  ['compliance','GCC Compliance','الامتثال الخليجي',Scale],
  ['crm','CRM Pipeline','إدارة العملاء',UsersRound],
  ['notifications','Notifications','الإشعارات',Bell],
] as const;
type Page=typeof pages[number][0];

async function load() {
  const me=await api.me();
  const [dashboard,properties,units,work,brokers,notices]=await Promise.all([
    api.dashboard(),api.properties(),api.units(),api.work(),api.brokers(),api.notifications(),
  ]);
  return {me,dashboard,properties,units,work,brokers,notices};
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
  },[arabic]);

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
    <a className="landing-return" href={landingOrigin}>← Back to Kaizen landing page</a>
    {error&&<p className="flash error" role="alert">{error}</p>}
    {loading?<p role="status">Checking session…</p>:<form onSubmit={signIn}>
      <label>Username<input name="username" autoComplete="username" defaultValue="shriya" required/></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
      <button className="primary" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
    </form>}
  </section></main>;

  const {properties,units,work,me,brokers,dashboard,notices}=data;
  const selectedPage=pages.find(item=>item[0]===page)??pages[0];
  const title=arabic?selectedPage[2]:selectedPage[1];
  const unread=notices.filter(item=>!item.read).length;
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
      case 'directory': return <><Directory brokers={brokers} me={me} run={run}/><h2>Owner mandates</h2>
        <WorkflowPage key={page} tabs={['MANDATE']} {...workflowProps}/></>;
      case 'properties': return <Portfolio properties={properties} units={units} selected={selected} select={setSelected} run={run}/>;
      case 'leasing': return <WorkflowPage key={page+leasingTab} initial={leasingTab} tabs={['LISTING','ENQUIRY','VIEWING','OFFER','ONBOARDING','LEASE']}
        creatable={['LISTING','ENQUIRY','VIEWING','OFFER','ONBOARDING']} {...workflowProps}/>;
      case 'vacancy': return <Vacancy {...workflowProps} assistant={()=>setAssistant('VACANCY_ACTIONS')}/>;
      case 'maintenance': return <WorkflowPage key={page} tabs={['WORK_ORDER','CONDITION']} {...workflowProps}
        summary="Coordinate assigned work and review handover records. Owners approve vendors and final closure."/>;
      case 'financials': return <>
        <div className="tile-grid metrics">{['QAR','AED'].map(currency=><article className="panel metric" key={currency}>
          <small>{currency} · Illustrative commission estimates</small><strong>{money(work.filter(row=>row.kind==='FINANCE'&&row.currency===currency&&row.status==='ESTIMATE')
            .reduce((sum,row)=>sum+(row.amount??0),0),currency)}</strong></article>)}</div>
        <WorkflowPage key={page} tabs={['FINANCE']} {...workflowProps} summary="Assigned-property estimates for coordination. Finance owns settlements and ledgers."/>
      </>;
      case 'documents': return <WorkflowPage key={page} tabs={['DOCUMENT']} creatable={['DOCUMENT']} {...workflowProps}
        summary="Register references to approved private documents for your assigned properties."/>;
      case 'health': return <WorkflowPage key={page} tabs={['BUILDING_ASSET']} {...workflowProps}
        summary="Review asset service dates and follow up with the assigned property team."/>;
      case 'compliance': return <WorkflowPage key={page} tabs={['COMPLIANCE']} creatable={['COMPLIANCE']} {...workflowProps}
        summary="Submit advertisement references for Company Admin review and track expiry dates."/>;
      case 'crm': return me.crmEnabled ? <WorkflowPage key={page} tabs={['ENQUIRY','VIEWING','OFFER']} creatable={['ENQUIRY','VIEWING','OFFER']} {...workflowProps}/>
        : <p className="panel empty">Company Admin controls access to the optional CRM workspace.</p>;
      case 'notifications': return notices.length ? <div className="panel rows">{notices.map(item=>
        <article key={item.workId} className="work-row inline between"><div><h3>{item.title}</h3><p>{label(item.kind)} · Due {item.dueOn}</p></div>
          {item.read?<Badge value="READ"/>:<button onClick={()=>run(()=>api.markRead(item.workId??'',item.version??0),'Notification marked as read.')}>Mark as read</button>}</article>
      )}</div> : <p className="panel empty">No reminders in the next 30 days.</p>;
    }
  };

  return <div className={'workspace '+(collapsed?'collapsed':'')}>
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
