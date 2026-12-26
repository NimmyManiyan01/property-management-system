'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { AlertTriangle, BadgeCheck, Bell, Building2, CalendarClock, CheckCircle2, CheckCheck, ClipboardCheck, ClipboardList, FileText, HeartHandshake, Inbox, ImagePlus, LockKeyhole, Mail, MapPin, MessageCircle, Phone, Save, Search, ShieldCheck, Star, Upload, UserRound, WalletCards, Wrench } from 'lucide-react';
import { localizedText } from '../shared/arabic';
import { money, statusLabel, tenantApi, type Broker, type Condition, type LifecycleEvent, type Notice, type Overview, type Run, type Statement, type Ticket, type TicketAttachment } from './api';

export function Panel({title, children, action}: {title:string;children:ReactNode;action?:ReactNode}) {
  return <section className="tn-panel"><div className="tn-spread"><h2>{title}</h2>{action}</div>{children}</section>;
}

export function TenantAccount({data,run,signOut}:{data:Overview;run:Run;signOut:()=>void}) {
  const [editing,setEditing]=useState(false);
  const [displayName,setDisplayName]=useState(data.profile.displayName);
  const [email,setEmail]=useState(data.profile.email);
  const [validation,setValidation]=useState('');
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!displayName.trim()||!email.trim()){setValidation('Enter your name and email address.');return;}
    setValidation('');
    void run(()=>tenantApi.updateProfile({displayName:displayName.trim(),email:email.trim()}),'Profile details updated.').then(ok=>{if(ok)setEditing(false);});
  }
  return <>
    <section className="tn-account-hero"><div><small>Tenant account</small><h1>Profile &amp; security</h1><p>Manage the identity details used across your tenancy records and property communications.</p></div><div className="tn-account-identity"><UserRound size={22}/><strong>{data.profile.displayName}</strong><span>Tenant access</span></div></section>
    <div className="tn-two tn-account-grid">
      <Panel title="Personal details" action={!editing&&<button onClick={()=>setEditing(true)}>Edit profile</button>}>
        {editing?<form className="tn-account-form" onSubmit={submit}><label>Display name<input value={displayName} maxLength={120} onChange={event=>setDisplayName(event.target.value)} required/></label><label>Email address<input type="email" value={email} maxLength={180} onChange={event=>setEmail(event.target.value)} required/></label>{validation&&<p role="alert" className="tn-account-validation">{validation}</p>}<div className="tn-actions"><button className="primary" disabled={pendingForm(displayName,email)}><Save size={14}/> Save changes</button><button type="button" onClick={()=>{setEditing(false);setDisplayName(data.profile.displayName);setEmail(data.profile.email);}}>Cancel</button></div></form>:<dl className="tn-detail-list"><div><dt>Full name</dt><dd>{data.profile.displayName}</dd></div><div><dt>Email</dt><dd>{data.profile.email}</dd></div><div><dt>Account type</dt><dd>Tenant</dd></div><div><dt>Record status</dt><dd className="tn-green">Verified profile</dd></div></dl>}
      </Panel>
      <Panel title="Security &amp; access"><div className="tn-security-list"><div><span className="tn-security-icon"><LockKeyhole size={16}/></span><span><strong>Secure tenant session</strong><small>Your session is protected by the Kaizen server and same-origin access controls.</small></span><b className="tn-green">Active</b></div><div><span className="tn-security-icon"><Mail size={16}/></span><span><strong>In-app notifications</strong><small>Important lease, maintenance and property updates appear in your workspace.</small></span><b className="tn-green">Enabled</b></div><div><span className="tn-security-icon"><ShieldCheck size={16}/></span><span><strong>Data visibility</strong><small>Your documents, statements and maintenance records are scoped to your tenant account.</small></span><b className="tn-green">Scoped</b></div></div><div className="tn-security-note"><ShieldCheck size={15}/><span>Password changes are managed by the Company Admin in this demo environment. Sign out when using a shared device.</span></div><button className="tn-signout-button" onClick={signOut}>Sign out of tenant workspace</button></Panel>
    </div>
    <section className="tn-panel tn-account-access"><div><small>Current tenancy access</small><h2>{data.lease?data.lease.residence:'Property discovery account'}</h2><p>{data.lease?`Unit ${data.lease.unit} · Contract ${data.lease.contract} · ${statusLabel(data.lease.status)}`:'You can explore homes, save listings and request a reservation before tenancy activation.'}</p></div><span className="tn-pill tn-green">{data.lease?'Active tenant':'Pre-tenancy'}</span></section>
  </>;
}

function pendingForm(displayName:string,email:string) { return !displayName.trim()||!email.trim(); }

function TenantCommandCenter({data,go}:{data:Overview;go:(page:string)=>void}) {
  const unread=data.notices.filter(notice=>!notice.seen).length;
  const openTickets=data.tickets.filter(ticket=>!['OWNER_CLOSED','COMPLETED','CLOSED'].includes(ticket.status));
  const awaitingConfirmation=openTickets.filter(ticket=>ticket.status==='AWAITING_TENANT').length;
  const conditionPending=data.conditions.filter(condition=>!condition.response).length;
  const expiringHold=data.reservations.some(row=>row.status==='HELD'&&Date.parse(row.expiresAt)-Date.now()<24*60*60*1000);
  const action=!data.lease
    ? {title:'Find a home that fits your life',detail:'Use natural-language search, private reference pins and commute-aware matching to begin your journey.',label:'Explore properties',page:'discovery'}
    : awaitingConfirmation
      ? {title:'Confirm completed maintenance',detail:`${awaitingConfirmation} service ${awaitingConfirmation===1?'request is':'requests are'} waiting for your confirmation.`,label:'Review maintenance',page:'maintenance'}
      : conditionPending
        ? {title:'Complete your condition passport',detail:`${conditionPending} move-in ${conditionPending===1?'observation needs':'observations need'} your response.`,label:'Review condition',page:'condition'}
        : unread
          ? {title:'Review your latest updates',detail:`You have ${unread} unread ${unread===1?'update':'updates'} across your tenancy journey.`,label:'Open notifications',page:'notices'}
          : expiringHold
            ? {title:'Your reservation window is closing soon',detail:'Review the hold and submit an application before the reservation expires.',label:'Review reservations',page:'wishlist'}
            : {title:'Your tenancy is on track',detail:'Review your statements, documents and service history whenever you need them.',label:'Open tenant records',page:'documents'};
  const quickActions=data.lease
    ? [['View statements','Review rent, payments and balances','documents'],['Report maintenance','Create and track a service request','maintenance'],['Condition passport','Review the move-in record','condition'],['Give feedback','Help improve your experience','feedback']]
    : [['Explore homes','Search available properties','discovery'],['Saved homes','Review your shortlist and holds','wishlist'],['Property agents','Find your leasing network','brokers'],['Feedback','Share your first impression','feedback']];
  const icon=(page:string)=>page==='maintenance'?<Wrench size={17}/>:page==='condition'?<ClipboardCheck size={17}/>:page==='feedback'?<Star size={17}/>:page==='brokers'?<Building2 size={17}/>:page==='wishlist'?<Inbox size={17}/>:page==='documents'?<WalletCards size={17}/>:<MapPin size={17}/>;
  return <>
    <section className="tn-command-center"><div className="tn-command-main"><small>Next best action</small><h2>{action.title}</h2><p>{action.detail}</p><button className="primary" onClick={()=>go(action.page)}>{action.label} <span aria-hidden="true">→</span></button></div><div className="tn-command-status"><div><span>Lease</span><strong>{data.lease?statusLabel(data.lease.status):'Not active'}</strong></div><div><span>Open service</span><strong>{openTickets.length}</strong></div><div><span>Unread updates</span><strong>{unread}</strong></div></div></section>
    <section className="tn-quick-actions" aria-label="Quick actions">{quickActions.map(([label,detail,page])=><button key={page} className="tn-quick-action" onClick={()=>go(page)}><span className="tn-quick-icon">{icon(page)}</span><span><strong>{label}</strong><small>{detail}</small></span><span className="tn-quick-arrow" aria-hidden="true">→</span></button>)}</section>
  </>;
}

function Tenant360Panel({data,statement,go}:{data:Overview;statement:Statement|null;go:(page:string)=>void}) {
  const unread=data.notices.filter(notice=>!notice.seen).length;
  const openTickets=data.tickets.filter(ticket=>!['OWNER_CLOSED','COMPLETED','CLOSED'].includes(ticket.status)).length;
  const conditionPending=data.conditions.filter(condition=>!condition.response).length;
  const daysRemaining=data.lease?Math.ceil((Date.parse(data.lease.endOn+'T23:59:59Z')-Date.now())/86400000):null;
  const renewalAttention=daysRemaining!==null&&daysRemaining<=60;
  const attention=(conditionPending?1:0)+(openTickets?1:0)+(renewalAttention?1:0)+(unread?1:0);
  const controls=[
    {title:'Lease & renewal',value:data.lease?(daysRemaining!==null&&daysRemaining<0?'Expired':renewalAttention?'Renewal approaching':'Active tenancy'):'Discovery stage',detail:data.lease?(daysRemaining!==null&&daysRemaining>=0?`${daysRemaining} days until expiry`:'Lease expiry requires review'):'Choose a home to start your application',page:data.lease?'leasing':'discovery',tone:daysRemaining!==null&&daysRemaining<0?'red':renewalAttention?'amber':'green'},
    {title:'Documents & payments',value:data.documents.length?`${data.documents.length} records available`:'Awaiting records',detail:statement?`Current balance ${money(statement.currency,statement.closingBalance)}`:'Statement is not loaded',page:'documents',tone:data.documents.length?'green':'amber'},
    {title:'Condition passport',value:conditionPending?`${conditionPending} response${conditionPending===1?'':'s'} needed`:'Up to date',detail:data.conditions.length?`${data.conditions.length} room observations tracked`:'Created after move-in handover',page:'condition',tone:conditionPending?'amber':'green'},
    {title:'Maintenance service',value:openTickets?`${openTickets} open request${openTickets===1?'':'s'}`:'No open requests',detail:'Track vendors, evidence and completion confirmation',page:'maintenance',tone:openTickets?'amber':'green'},
    {title:'Communication',value:unread?`${unread} unread update${unread===1?'':'s'}`:'All updates reviewed',detail:'Notifications and tracked property requests',page:'notices',tone:unread?'blue':'green'},
  ];
  return <section className="tn-360-panel"><div className="tn-360-heading"><div><small>Tenant 360</small><h2>Tenancy control view</h2><p>One consolidated view of your lease, records, condition, service and communication status.</p></div><span className={'tn-360-overall '+(attention?'attention':'healthy')}><ShieldCheck size={15}/>{attention?`${attention} item${attention===1?'':'s'} need attention`:'Everything is on track'}</span></div><div className="tn-360-grid">{controls.map(control=><button key={control.title} className="tn-360-card" onClick={()=>go(control.page)}><span className={'tn-360-card-icon '+control.tone}>{control.title==='Maintenance service'?<Wrench size={16}/>:control.title==='Condition passport'?<ClipboardCheck size={16}/>:control.title==='Communication'?<Bell size={16}/>:control.title==='Documents & payments'?<WalletCards size={16}/>:<CalendarClock size={16}/>}</span><span className="tn-360-card-copy"><strong>{control.title}</strong><b>{control.value}</b><small>{control.detail}</small></span><span className="tn-360-card-arrow" aria-hidden="true">→</span></button>)}</div></section>;
}

export function TenantBrokers({brokers}:{brokers:Broker[]}) {
  const [query,setQuery]=useState('');
  const [market,setMarket]=useState('');
  const [selected,setSelected]=useState<Broker|null>(null);
  const visible=brokers.filter(broker=>(!market||broker.market===market)&&[broker.name,broker.agency,broker.license,broker.market].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const initials=(name:string)=>name.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase();
  return <>
    <section className="tn-agent-hero"><div><small>Trusted leasing network</small><h1>Find the right property agent</h1><p>Compare assigned agents by market and contact the right team for your next move.</p></div><div className="tn-agent-stat"><strong>{brokers.length}</strong><span>verified agents</span></div></section>
    <section className="tn-panel tn-agent-toolbar"><label className="tn-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search agents, agencies or licence numbers…" aria-label="Search property agents"/></label>
      <select value={market} onChange={e=>setMarket(e.target.value)} aria-label="Filter agents by market"><option value="">All markets</option><option value="Qatar">Qatar</option><option value="UAE">UAE</option></select><span>{visible.length} agents available</span></section>
    <div className="tn-agent-grid">{visible.map(broker=><article className="tn-agent-card" key={broker.id}><div className="tn-agent-card-top"><div className="tn-agent-avatar" aria-label={`Temporary profile photo for ${broker.name}`}>{initials(broker.name)}</div><span className="tn-agent-verified"><BadgeCheck size={14}/> Verified</span></div>
      <h2>{broker.name}</h2><p className="tn-agent-agency">{broker.agency}</p><p className="tn-agent-market">{broker.market} · Leasing &amp; property services</p>
      <div className="tn-agent-license"><span>Licence</span><strong>{broker.license}</strong></div><button className="tn-agent-contact" type="button" onClick={()=>setSelected(broker)}>View agent profile</button></article>)}</div>
    {!visible.length&&<p className="tn-panel">No property agents match your filters.</p>}
    {selected&&<div className="tn-agent-modal-backdrop" role="presentation" onClick={event=>{if(event.target===event.currentTarget)setSelected(null);}}>
      <section className="tn-agent-modal" role="dialog" aria-modal="true" aria-labelledby="tenant-agent-profile-title">
        <div className="tn-spread"><h2 id="tenant-agent-profile-title">Agent profile</h2><button className="tn-link" aria-label="Close agent profile" onClick={()=>setSelected(null)}>Close</button></div>
        <div className="tn-agent-modal-identity"><div className="tn-agent-avatar">{selected.name.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</div><div><h3>{selected.name}</h3><p>{selected.agency}</p></div></div>
        <dl className="tn-detail-list"><div><dt>Market</dt><dd>{selected.market}</dd></div><div><dt>Licence</dt><dd>{selected.license}</dd></div><div><dt>Service</dt><dd>Leasing and property management</dd></div><div><dt>Status</dt><dd className="tn-green">Verified</dd></div></dl>
        <p className="tn-agent-modal-note">This agent is part of your assigned leasing network. Contact details and appointment actions can be connected when the communication service is enabled.</p>
      </section>
    </div>}
  </>;
}

export function Dashboard({data,statement,go}:{
  data:Overview; statement:Statement|null; go:(page:string)=>void;
}) {
  const {lease}=data;
  const holds=data.reservations.filter(row=>row.status==='HELD').length;
  const openTickets=data.tickets.filter(row=>!['COMPLETED','CLOSED'].includes(row.status)).length;
  const latestNotices=data.notices.filter(notice=>!notice.seen).slice(0,3);
  if (!lease) return <>
    <div className="tn-hero"><div><small>Tenant workspace</small><h1>Find your next home</h1><p>Search available homes, shortlist units and manage reservation holds.</p></div>
      <button onClick={()=>go('discovery')}>Explore properties</button></div>
    <div className="tn-metrics"><button className="tn-card" onClick={()=>go('wishlist')}><span>Unit Reservations</span><strong>{holds}</strong></button></div>
    <TenantCommandCenter data={data} go={go}/>
    <Tenant360Panel data={data} statement={statement} go={go}/>
    <div className="tn-two">
      <Panel title="Tenant profile"><p><UserRound size={15}/> <strong>{data.profile.displayName}</strong></p><p>{data.profile.email}</p>
        <div className="tn-actions"><button onClick={()=>go('feedback')}>Share feedback</button><button onClick={()=>go('discovery')}>Explore properties</button></div></Panel>
      <Panel title="Notifications">{latestNotices.length?latestNotices.map(notice=><div className="tn-row" key={notice.id}><strong>{notice.title}</strong><p>{notice.message}</p></div>):<p>No new notifications.</p>}</Panel>
    </div>
  </>;
  const today=Date.now();
  const days=Math.ceil((Date.parse(lease.endOn+'T23:59:59Z')-today)/86400000);
  const expiry=days<0?'Expired':days<=60?'Expiring':'Active';
  const cards=[
    {title:'Monthly Rent',value:money(lease.currency,lease.monthlyRent,0),detail:'Due 1st of month'},
    {title:lease.endOn.slice(0,4)+' Closing Balance',value:statement?money(statement.currency,statement.closingBalance):'—',
      detail:statement?'Paid · '+money(statement.currency,statement.paid):'Annual statement',page:'documents'},
    {title:'My Maintenance Tickets',value:data.tickets.length,detail:'Owner assigns verified provider',page:'maintenance'},
    {title:'Unit Reservations',value:holds,detail:'Active reservation holds',page:'wishlist'},
  ];
  return <>
    <div className="tn-hero">
      <div><small>Active Residence · {lease.propertyCode}</small><h1>{lease.residence} — Unit {lease.unit}</h1>
        <p>Contract {lease.contract} · Expires {lease.endOn} · Monthly Rent {money(lease.currency,lease.monthlyRent)}</p></div>
      <div className="tn-actions"><button onClick={()=>go('documents')}>View Statements</button>
        <button className="tn-outline" onClick={()=>go('maintenance')}>Report Maintenance</button></div>
    </div>
    <div className="tn-metrics">{cards.map(card=>{
      const content=<><span>{card.title}</span><strong>{card.value}</strong><small>{card.detail}</small></>;
      return card.page
        ? <button key={card.title} className="tn-card" onClick={()=>go(card.page!)}>{content}</button>
        : <div key={card.title} className="tn-card">{content}</div>;
    })}</div>
    <TenantCommandCenter data={data} go={go}/>
    <Tenant360Panel data={data} statement={statement} go={go}/>
    <div className="tn-two">
      <Panel title="Tenant profile"><p><UserRound size={15}/> <strong>{data.profile.displayName}</strong></p><p>{data.profile.email}</p>
        <div className="tn-actions"><button onClick={()=>go('feedback')}>Share feedback</button><button onClick={()=>go('documents')}>View documents</button></div></Panel>
      <Panel title="Lease and property details"><p><MapPin size={15}/> <strong>{lease.residence}</strong></p>
        <dl className="tn-detail-list"><div><dt>Property code</dt><dd>{lease.propertyCode}</dd></div><div><dt>Unit</dt><dd>{lease.unit}</dd></div>
          <div><dt>Contract</dt><dd>{lease.contract}</dd></div><div><dt>Lease period</dt><dd>{lease.startOn} – {lease.endOn}</dd></div>
          <div><dt>Monthly rent</dt><dd>{money(lease.currency,lease.monthlyRent)}</dd></div><div><dt>Status</dt><dd>{statusLabel(lease.status)}</dd></div></dl></Panel>
    </div>
    <div className="tn-two">
      <Panel title="Payment and maintenance overview"><div className="tn-detail-list"><div><dt><WalletCards size={15}/> Current balance</dt><dd>{statement?money(statement.currency,statement.closingBalance):'Not loaded'}</dd></div>
        <div><dt><WalletCards size={15}/> Last paid</dt><dd>{statement?money(statement.currency,statement.paid):'Not loaded'}</dd></div>
        <div><dt><Wrench size={15}/> Open maintenance tickets</dt><dd>{openTickets}</dd></div></div>
        <div className="tn-actions"><button onClick={()=>go('documents')}>View statements</button><button onClick={()=>go('maintenance')}>Manage maintenance</button></div></Panel>
      <Panel title="Notifications"><div>{latestNotices.length?latestNotices.map(notice=><div className="tn-row" key={notice.id}><strong><Bell size={14}/> {notice.title}</strong><p>{notice.message}</p></div>):<p>No new notifications.</p>}</div>
        <button className="tn-link" onClick={()=>go('notices')}>View all notifications</button></Panel>
    </div>
    <div className="tn-two">
      <section className="tn-panel">
        <div className="tn-spread"><h2><CalendarClock size={16}/> Lease Expiry &amp; Renewal Notice</h2>
          <span className={'tn-pill '+(expiry==='Expiring'?'tn-amber':expiry==='Expired'?'tn-red':'tn-green')}>{expiry}</span></div>
        <p>Your lease expires on <strong>{lease.endOn}</strong>. Alert schedule: 60 / 30 / 15 / 7 days before expiry.</p>
        <div className="tn-actions"><button onClick={()=>go('leasing')}>Lease &amp; Onboarding Checklist</button>
          <button onClick={()=>go('condition')}>Condition Passport</button></div>
      </section>
      <section className="tn-panel"><div className="tn-spread"><h2><FileText size={16}/> Recent Documents &amp; Statements</h2>
        <button className="tn-link" onClick={()=>go('documents')}>All Documents</button></div>
        {data.documents.slice(0,3).map(doc=><div className="tn-docline" key={doc.id}><span>{doc.title}</span><span className="tn-green">● Approved</span></div>)}
      </section>
    </div>
  </>;
}

function exportFile(name:string, text:string, type:string) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function safeDownloadName(value:string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'kaizen-tenant-record';
}

export function Statements({lease}: {lease: NonNullable<Overview['lease']>}) {
  const [year,setYear]=useState(new Date().getFullYear());
  const [month,setMonth]=useState('');
  const [tableView,setTableView]=useState<'comfortable'|'compact'>('comfortable');
  const [statement,setStatement]=useState<Statement|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    let live=true;
    setStatement(null);setError('');
    tenantApi.statement(year,month).then(value=>{if(live)setStatement(value);})
      .catch(error=>{if(live)setError(error.message);});
    return ()=>{live=false;};
  },[year,month]);

  function exportStatement() {
    if (!statement) return;
    const csv=(value:string|number)=>{
      const text=String(value);
      const safe=typeof value==='string'&&/^[=+@\-\t\r]/.test(text)?"'"+text:text;
      return '"'+safe.replaceAll('"','""')+'"';
    };
    const data=[
      ['Date','Description','Type','Amount','Currency'],
      ...statement.entries.map(x=>[x.postedOn,x.description,x.kind,x.amount,statement.currency]),
    ];
    exportFile('kaizen-statement-'+year+(month?'-'+month:'')+'.csv',data.map(row=>row.map(csv).join(',')).join('\r\n'),'text/csv;charset=utf-8');
  }

  return <Panel title="Monthly & Yearly Statements" action={<button disabled={!statement} onClick={exportStatement}>Download CSV</button>}>
    <div className="tn-actions">
      <label>Year<input type="number" min={2000} max={2100} value={year||''} onChange={e=>setYear(Number(e.target.value))}/></label>
      <label>Period<select value={month} onChange={e=>setMonth(e.target.value)}><option value="">Full year</option>
        {Array.from({length:12},(_,i)=><option key={i} value={i+1}>{new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2026,i,1)))}</option>)}
      </select></label><label>Table view<select value={tableView} onChange={e=>setTableView(e.target.value as typeof tableView)}><option value="comfortable">Comfortable</option><option value="compact">Compact full view</option></select></label>
    </div>
    {error&&<p role="alert">{error}</p>}
    {!statement&&!error&&<p>Loading statement…</p>}
    {statement&&<>
      <div className="tn-metrics">
        {([['Opening balance',statement.openingBalance],['Billed',statement.charged],['Paid',statement.paid],['Closing balance',statement.closingBalance]] as const)
          .map(([name,amount])=><div className="tn-card" key={name}><span>{name}</span><strong>{money(statement.currency,amount)}</strong></div>)}
      </div>
      <div className={'tn-table '+(tableView==='compact'?'tn-table-compact':'')}><table><thead><tr><th>Date</th><th>Description</th><th>Type</th><th>Amount</th></tr></thead>
        <tbody>{statement.entries.map((entry,index)=><tr key={index}><td>{entry.postedOn}</td><td>{entry.description}</td>
          <td>{statusLabel(entry.kind)}</td><td>{money(statement.currency,entry.amount)}</td></tr>)}</tbody></table></div>
      {!statement.entries.length&&<p>There are no postings for this period.</p>}
    </>}
  </Panel>;
}

export function Documents({documents}: {documents:Overview['documents']}) {
  const [content,setContent]=useState<{title:string;body:string}|null>(null);
  const [error,setError]=useState('');
  async function preview(id:string) {
    setError('');setContent(null);
    try { setContent(await tenantApi.document(id)); } catch(error) {setError((error as Error).message);}
  }
  return <Panel title={`Documents (${documents.length})`} action={<span className="tn-pill">Tenant records</span>}>
    <div className="tn-document-summary"><FileText size={18}/><div><strong>Important tenancy documents</strong><span>Keep your lease, building rules, and onboarding records in one place.</span></div></div>
    {documents.map(doc=><div className="tn-spread tn-row" key={doc.id}><span><FileText size={16}/> {doc.title}</span>
      <button onClick={()=>void preview(doc.id)}>View</button></div>)}
    {!documents.length&&<p>No documents are available yet.</p>}
    {error&&<p role="alert">{error}</p>}
    {content&&<section className="tn-panel tn-preview"><div className="tn-spread"><h3>{content.title}</h3><button onClick={()=>setContent(null)}>Close</button></div>
      <p>{content.body}</p><button onClick={()=>exportFile(`${safeDownloadName(content.title)}.txt`,content.body,'text/plain;charset=utf-8')}>Download document</button>
    </section>}
  </Panel>;
}

export function Maintenance({data,run}:{data:Overview;run:Run}) {
  const [report,setReport]=useState(false);
  const [filter,setFilter]=useState<'all'|'open'|'closed'>('all');
  const [query,setQuery]=useState('');
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values=new FormData(event.currentTarget);
    const input={title:String(values.get('title')),category:String(values.get('category')),description:String(values.get('description'))};
    void run(()=>tenantApi.ticket(input),'Maintenance request submitted.').then(ok=>{if(ok)setReport(false);});
  }
  const openTickets=data.tickets.filter(ticket=>!['OWNER_CLOSED','COMPLETED','CLOSED'].includes(ticket.status));
  const closedTickets=data.tickets.filter(ticket=>['OWNER_CLOSED','COMPLETED','CLOSED'].includes(ticket.status));
  const visibleTickets=(filter==='open'?openTickets:filter==='closed'?closedTickets:data.tickets).filter(ticket=>[ticket.title,ticket.category,ticket.description,ticket.status].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <Panel title="Maintenance & Vendors" action={data.lease&&<button className="primary" onClick={()=>setReport(x=>!x)}>{report?'Close form':'Report Maintenance'}</button>}>
    <section className="tn-maintenance-hero"><div><small>Resident service center</small><h2>Keep your home running smoothly</h2><p>Your owner assigns verified providers. Track every request and confirm completed work here.</p></div><div className="tn-maintenance-health"><strong>{openTickets.length}</strong><span>open request{openTickets.length===1?'':'s'}</span></div></section>
    <div className="tn-maintenance-summary"><div><span>Open</span><strong>{openTickets.length}</strong></div><div><span>Awaiting your confirmation</span><strong>{data.tickets.filter(ticket=>ticket.status==='AWAITING_TENANT').length}</strong></div><div><span>Closed</span><strong>{closedTickets.length}</strong></div></div>
    {report&&<form className="tn-form" onSubmit={submit}>
      <label>Title<input name="title" required maxLength={120}/></label>
      <label>Category<select name="category"><option value="GENERAL">General</option><option>HVAC</option><option>PLUMBING</option><option>ELECTRICAL</option></select></label>
      <label>Description<textarea name="description" required maxLength={1800} rows={4}/></label>
      <button className="primary">Submit request</button>
    </form>}
    <div className="tn-maintenance-toolbar"><div className="tn-maintenance-filters"><button className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>All <strong>{data.tickets.length}</strong></button><button className={filter==='open'?'active':''} onClick={()=>setFilter('open')}>Open <strong>{openTickets.length}</strong></button><button className={filter==='closed'?'active':''} onClick={()=>setFilter('closed')}>Closed <strong>{closedTickets.length}</strong></button></div><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search maintenance requests…" aria-label="Search maintenance requests"/></div>
    {visibleTickets.map(ticket=><article key={ticket.id} className={'tn-maintenance-ticket '+(ticket.status==='AWAITING_TENANT'?'needs-confirmation':'')}>
      <div><h3>{ticket.title}</h3><p>{statusLabel(ticket.category)} · {ticket.description}</p></div>
      <div className="tn-actions"><span className="tn-pill">{statusLabel(ticket.status)}</span>
        {ticket.status==='AWAITING_TENANT'&&<button onClick={()=>void run(()=>tenantApi.confirm(ticket.id),'Work completion recorded.')}>Mark Work Completed</button>}</div>
    </article>)}
    {!visibleTickets.length&&<div className="tn-empty-action"><p>{data.tickets.length?'No requests match this filter.':'No maintenance requests yet.'}</p>{data.lease&&<button onClick={()=>setReport(true)}>Report your first issue</button>}</div>}
  </Panel>;
}

function LegacyMaintenanceOperations({data,run}:{data:Overview;run:Run}) {
  const [report,setReport]=useState(false);
  const [filter,setFilter]=useState<'all'|'open'|'closed'>('all');
  const [query,setQuery]=useState('');
  const [expanded,setExpanded]=useState('');
  const [attachments,setAttachments]=useState<Record<string,TicketAttachment[]>>({});
  const [attachmentBusy,setAttachmentBusy]=useState('');
  const [attachmentError,setAttachmentError]=useState('');
  const openTickets=data.tickets.filter(ticket=>!['OWNER_CLOSED','COMPLETED','CLOSED'].includes(ticket.status));
  const closedTickets=data.tickets.filter(ticket=>['OWNER_CLOSED','COMPLETED','CLOSED'].includes(ticket.status));
  const awaiting=data.tickets.filter(ticket=>ticket.status==='AWAITING_TENANT');
  const visibleTickets=(filter==='open'?openTickets:filter==='closed'?closedTickets:data.tickets).filter(ticket=>[ticket.title,ticket.category,ticket.description,ticket.status,ticket.vendorName,ticket.vendorCompany].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const vendors=Array.from(new Map(data.tickets.filter(ticket=>ticket.vendorId).map(ticket=>[ticket.vendorId as string,ticket])).values());
  const loadAttachments=async (ticketId:string) => {
    setAttachmentError('');
    try { const rows=await tenantApi.attachments(ticketId); setAttachments(current=>({...current,[ticketId]:rows})); }
    catch(error) { setAttachmentError((error as Error).message); }
  };
  const toggleDetails=(ticketId:string) => { const next=expanded===ticketId?'':ticketId; setExpanded(next); if(next&&!attachments[ticketId])void loadAttachments(ticketId); };
  const uploadPhoto=async (ticketId:string,file:File) => {
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)){setAttachmentError('Only JPG, PNG and WebP images are supported.');return;}
    if(file.size>10*1024*1024){setAttachmentError('Images must be 10 MB or smaller.');return;}
    setAttachmentError('');setAttachmentBusy(ticketId);
    try { const ok=await run(()=>tenantApi.uploadAttachment(ticketId,file),'Maintenance photo uploaded.'); if(ok)await loadAttachments(ticketId); }
    finally { setAttachmentBusy(''); }
  };
  const formatBytes=(size:number)=>size<1024*1024?`${Math.max(1,Math.round(size/1024))} KB`:`${(size/1024/1024).toFixed(1)} MB`;
  const stage=(status:string)=>status==='OPEN'?1:status==='ASSIGNED'?2:['AWAITING_TENANT','TENANT_CONFIRMED'].includes(status)?3:4;
  const resolved=(status:string)=>['OWNER_CLOSED','COMPLETED','CLOSED'].includes(status);
  const submit=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();const values=new FormData(event.currentTarget);const input={title:String(values.get('title')),category:String(values.get('category')),description:String(values.get('description'))};void run(()=>tenantApi.ticket(input),'Maintenance request submitted.').then(ok=>{if(ok)setReport(false);});};
  return <Panel title="Maintenance & Vendors" action={data.lease&&<button className="primary" onClick={()=>setReport(value=>!value)}>{report?'Close form':'Report Maintenance'}</button>}>
    <section className="tn-maintenance-hero"><div><small>Resident service center</small><h2>One place for every service request</h2><p>See who is handling the work, follow each milestone, and attach clear evidence for faster resolution.</p></div><div className="tn-maintenance-health"><strong>{openTickets.length}</strong><span>open request{openTickets.length===1?'':'s'}</span></div></section>
    <div className="tn-maintenance-summary"><div><span>Open requests</span><strong>{openTickets.length}</strong></div><div><span>Awaiting your confirmation</span><strong>{awaiting.length}</strong></div><div><span>Closed requests</span><strong>{closedTickets.length}</strong></div></div>
    {vendors.length>0&&<section className="tn-vendor-directory"><div className="tn-spread"><div><h2>Assigned service partners</h2><p>Verified providers currently linked to your maintenance requests.</p></div><span className="tn-pill">{vendors.length} {vendors.length===1?'vendor':'vendors'}</span></div><div className="tn-vendor-directory-grid">{vendors.map(ticket=><article key={ticket.vendorId}><div className="tn-vendor-avatar">{ticket.vendorName?.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</div><div><div className="tn-spread"><strong>{ticket.vendorCompany}</strong>{ticket.vendorVerified&&<span className="tn-vendor-verified"><ShieldCheck size={13}/> Verified</span>}</div><p>{ticket.vendorName} · {ticket.vendorTrade}</p><small>{ticket.vendorRating?`${ticket.vendorRating}/5 service rating`:'Rating not available'}</small></div></article>)}</div></section>}
    {report&&<form className="tn-form tn-maintenance-form" onSubmit={submit}><div className="tn-form-intro"><ImagePlus size={19}/><div><strong>Report a maintenance issue</strong><span>Describe the issue clearly. You can attach photos to the request after it is created.</span></div></div><label>Title<input name="title" required maxLength={120} placeholder="e.g. Water leaking under the kitchen sink"/></label><label>Category<select name="category"><option value="GENERAL">General</option><option value="HVAC">HVAC</option><option value="PLUMBING">Plumbing</option><option value="ELECTRICAL">Electrical</option></select></label><label>Description<textarea name="description" required maxLength={1800} rows={4} placeholder="Tell us what happened, where it is, and when you first noticed it."/></label><button className="primary">Submit request</button></form>}
    <div className="tn-maintenance-toolbar"><div className="tn-maintenance-filters"><button className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>All <strong>{data.tickets.length}</strong></button><button className={filter==='open'?'active':''} onClick={()=>setFilter('open')}>Open <strong>{openTickets.length}</strong></button><button className={filter==='closed'?'active':''} onClick={()=>setFilter('closed')}>Closed <strong>{closedTickets.length}</strong></button></div><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search requests, vendors or categories…" aria-label="Search maintenance requests"/></div>
    {visibleTickets.map(ticket=>{const detailsOpen=expanded===ticket.id;const ticketAttachments=attachments[ticket.id]??[];const isResolved=resolved(ticket.status);const photoCount=ticket.attachmentCount??ticketAttachments.length;return <article key={ticket.id} className={'tn-maintenance-ticket tn-maintenance-ticket-card '+(ticket.status==='AWAITING_TENANT'?'needs-confirmation':'')}><div className="tn-maintenance-ticket-main"><div className="tn-maintenance-ticket-top"><div><h3>{ticket.title}</h3><p>{statusLabel(ticket.category)} · {ticket.description}</p></div><span className="tn-pill">{statusLabel(ticket.status)}</span></div><div className="tn-workflow-track" aria-label={`Maintenance status: ${statusLabel(ticket.status)}`}>{['Reported','Assigned','In service','Resolved'].map((label,index)=><div className={index<stage(ticket.status)?'complete':''} key={label}><span>{index<stage(ticket.status)?'✓':index+1}</span><small>{label}</small></div>)}</div><div className="tn-ticket-meta">{ticket.vendorName?<span><ShieldCheck size={14}/> {ticket.vendorCompany}</span>:isResolved?<span><CheckCircle2 size={14}/> Service completed</span>:<span><Wrench size={14}/> Awaiting vendor assignment</span>}{ticket.scheduledFor&&<span><CalendarClock size={14}/> Scheduled {new Date(ticket.scheduledFor).toLocaleString()}</span>}{(photoCount>0||!isResolved)&&<span><ImagePlus size={14}/> {photoCount} {photoCount===1?'photo':'photos'}</span>}</div><div className="tn-ticket-actions"><button onClick={()=>toggleDetails(ticket.id)}>{detailsOpen?'Hide details':'View details & evidence'}</button>{ticket.status==='AWAITING_TENANT'&&<button className="primary" onClick={()=>void run(()=>tenantApi.confirm(ticket.id),'Work completion recorded.')}>Confirm completed work</button>}</div>{detailsOpen&&<div className="tn-ticket-detail"><section className="tn-vendor-assignment"><div className="tn-spread"><div><small>{ticket.vendorName?'Assigned service partner':isResolved?'Service closure record':'Assigned service partner'}</small><h4>{ticket.vendorCompany??(isResolved?'Completed service record':'Assignment in progress')}</h4></div>{ticket.vendorVerified&&<span className="tn-vendor-verified"><ShieldCheck size={14}/> Verified provider</span>}</div>{ticket.vendorName?<><p>{ticket.vendorName} · {ticket.vendorTrade}</p><div className="tn-vendor-contact">{ticket.vendorPhone&&<a href={`tel:${ticket.vendorPhone}`}><Phone size={14}/> {ticket.vendorPhone}</a>}{ticket.vendorEmail&&<a href={`mailto:${ticket.vendorEmail}`}><Mail size={14}/> {ticket.vendorEmail}</a>}{ticket.vendorRating&&<span>★ {ticket.vendorRating}/5</span>}</div></>:<p>{isResolved?'This closed ticket has no vendor details recorded in the legacy service data.':'The property team is selecting a verified provider for this request.'}</p>}</section><section className="tn-ticket-evidence"><div className="tn-spread"><div><h4>Photos &amp; evidence</h4><p>{isResolved?'Evidence archived with this completed service request.':'Attach clear images of the issue or completed work.'}</p></div>{!isResolved&&<label className="tn-upload-button"><Upload size={14}/> {attachmentBusy===ticket.id?'Uploading…':'Add photo'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={attachmentBusy===ticket.id} onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void uploadPhoto(ticket.id,file);}}/></label>}</div>{attachmentError&&<p className="tn-upload-error" role="alert">{attachmentError}</p>}{!ticketAttachments.length?<div className="tn-evidence-empty"><ImagePlus size={20}/><span>{isResolved?'No evidence photos were archived for this closed ticket.':'No photos attached yet. Add a photo to give the vendor better context.'}</span></div>:<div className="tn-evidence-grid">{ticketAttachments.map((attachment,index)=><a className="tn-evidence-item" href={tenantApi.attachmentUrl(ticket.id,attachment.id)} target="_blank" rel="noreferrer" key={attachment.id}><img src={tenantApi.attachmentUrl(ticket.id,attachment.id)} alt={`${ticket.title} evidence ${index+1}`}/><span>{attachment.fileName} · {formatBytes(attachment.sizeBytes)}</span></a>)}</div>}</section></div>}</div></article>})}
    {!visibleTickets.length&&<div className="tn-empty-action"><p>{data.tickets.length?'No requests match this filter.':'No maintenance requests yet.'}</p>{data.lease&&<button onClick={()=>setReport(true)}>Report your first issue</button>}</div>}
  </Panel>;
}

function AssignedMaintenancePanel({assignments}:{assignments:NonNullable<Overview['maintenanceAssignments']>}) {
  if(!assignments.length) return null;
  return <section className="tn-panel tn-assigned-maintenance">
    <div className="tn-spread"><div><small>Property service transparency</small><h2>Assigned property maintenance</h2><p>See which verified maintenance vendor is handling each approved work order for your home.</p></div><span className="tn-pill">{assignments.length} {assignments.length===1?'work order':'work orders'}</span></div>
    <div className="tn-assigned-maintenance-grid">{assignments.map(item=><article key={item.workId}>
      <div className="tn-assigned-maintenance-top"><div><small>{item.propertyName} · {item.unit}</small><h3>{item.title}</h3></div><span className="tn-pill">{statusLabel(item.status)}</span></div>
      <div className="tn-assigned-maintenance-vendor"><div className="tn-vendor-avatar">{item.vendorCompany?.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</div><div><strong>{item.vendorCompany}</strong><p>{item.vendorName} · {item.vendorTrade}</p>{item.vendorVerified&&<span className="tn-vendor-verified"><ShieldCheck size={13}/> Verified maintenance provider</span>}</div></div>
      <div className="tn-assigned-maintenance-meta">{item.slaDueOn&&<span>Service due {item.slaDueOn}</span>}{item.vendorPhone&&<a href={`tel:${item.vendorPhone}`}><Phone size={13}/> {item.vendorPhone}</a>}{item.vendorEmail&&<a href={`mailto:${item.vendorEmail}`}><Mail size={13}/> {item.vendorEmail}</a>}</div>
    </article>)}</div>
  </section>;
}

export function MaintenanceOperations({data,run}:{data:Overview;run:Run}) {
  return <><AssignedMaintenancePanel assignments={data.maintenanceAssignments??[]}/><LegacyMaintenanceOperations data={data} run={run}/></>;
}

export function ConditionPassport({conditions,tickets,run}:{conditions:Condition[];tickets:Ticket[];run:Run}) {
  const [filter,setFilter]=useState<'all'|'open'|'followup'|'acknowledged'>('all');
  const acknowledged=conditions.filter(row=>row.response==='ACKNOWLEDGED');
  const followUp=conditions.filter(row=>row.response==='FOLLOW_UP');
  const open=conditions.filter(row=>!row.response);
  const visible=filter==='open'?open:filter==='followup'?followUp:filter==='acknowledged'?acknowledged:conditions;
  const progress=conditions.length?Math.round((acknowledged.length/conditions.length)*100):0;
  const maintenanceOpen=tickets.filter(ticket=>!['OWNER_CLOSED','COMPLETED','CLOSED'].includes(ticket.status));
  const maintenanceClosed=tickets.length-maintenanceOpen.length;
  const categoryCounts=tickets.reduce<Record<string,number>>((counts,ticket)=>{counts[ticket.category]=(counts[ticket.category]??0)+1;return counts;},{});
  const mostFrequentCategory=Object.entries(categoryCounts).sort((a,b)=>b[1]-a[1])[0];
  const latestTicket=tickets.slice().sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))[0];
  const report=()=>{
    const lines=['KAIZEN TENANT CONDITION & MAINTENANCE REPORT','',`Generated: ${new Date().toISOString()}`,'','UNIT MAINTENANCE ANALYSIS',`Total maintenance requests: ${tickets.length}`,`Resolved requests: ${maintenanceClosed}`,`Open actions: ${maintenanceOpen.length}`,`Most frequent service: ${mostFrequentCategory?`${statusLabel(mostFrequentCategory[0])} (${mostFrequentCategory[1]})`:'No recorded service'}`,`Latest activity: ${latestTicket?`${latestTicket.createdAt} - ${latestTicket.title}`:'No recorded activity'}`,'','CONDITION SUMMARY',`Total observations: ${conditions.length}`,`Acknowledged: ${acknowledged.length}`,`Follow-up requested: ${followUp.length}`,`Needs response: ${open.length}`,'','ROOM OBSERVATIONS',...conditions.map(row=>`- ${row.room}: ${row.observation} [${row.response??'NEEDS_RESPONSE'}]`),'','MAINTENANCE HISTORY',...tickets.map(ticket=>`- ${ticket.createdAt} | ${ticket.title} | ${statusLabel(ticket.category)} | ${statusLabel(ticket.status)} | ${ticket.description}`),'',`Open maintenance requests: ${maintenanceOpen.length}`];
    exportFile('tenant-condition-maintenance-report.txt',lines.join('\n'),'text/plain;charset=utf-8');
  };
  return <Panel title="Digital Property Condition Passport">
    <section className="tn-condition-hero"><div><small>Move-in record</small><h2>Know the condition of every room</h2><p>Review observations, acknowledge accurate records, and request follow-up where needed.</p></div><div className="tn-condition-progress"><strong>{progress}%</strong><span>acknowledged</span></div></section>
    <div className="tn-condition-summary"><div><span>Total observations</span><strong>{conditions.length}</strong></div><div><span>Needs response</span><strong>{open.length}</strong></div><div><span>Follow-up requested</span><strong>{followUp.length}</strong></div><div><span>Acknowledged</span><strong>{acknowledged.length}</strong></div></div>
    <div className="tn-condition-filters"><button className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>All <strong>{conditions.length}</strong></button><button className={filter==='open'?'active':''} onClick={()=>setFilter('open')}>Needs response <strong>{open.length}</strong></button><button className={filter==='followup'?'active':''} onClick={()=>setFilter('followup')}>Follow-up <strong>{followUp.length}</strong></button><button className={filter==='acknowledged'?'active':''} onClick={()=>setFilter('acknowledged')}>Acknowledged <strong>{acknowledged.length}</strong></button><button className="tn-report-button" onClick={report}>Download full report</button></div>
    <div className="tn-condition-grid">{visible.map(row=><article className={'tn-condition-card '+(row.response==='FOLLOW_UP'?'followup':'')} key={row.id}><div className="tn-spread"><h3><ClipboardCheck size={17}/> {row.room}</h3>{row.response==='ACKNOWLEDGED'?<span className="tn-condition-status good"><CheckCircle2 size={14}/> Acknowledged</span>:row.response==='FOLLOW_UP'?<span className="tn-condition-status warning"><AlertTriangle size={14}/> Follow-up</span>:<span className="tn-condition-status open">Needs response</span>}</div><p>{row.observation}</p>{!row.response&&<div className="tn-actions"><button onClick={()=>void run(()=>tenantApi.condition(row.id,'ACKNOWLEDGED'),'Observation acknowledged.')}>Acknowledge</button><button onClick={()=>void run(()=>tenantApi.condition(row.id,'FOLLOW_UP'),'Follow-up requested.')}>Request follow-up</button></div>}{row.response==='FOLLOW_UP'&&<p className="tn-condition-note">Follow-up has been requested from the property team.</p>}</article>)}</div>
    <section className="tn-maintenance-insights"><div className="tn-spread"><div><h2>Unit maintenance intelligence</h2><p>A quick operational view of this unit’s service history.</p></div><span className="tn-pill">{maintenanceOpen.length?'Action needed':'Up to date'}</span></div><div className="tn-maintenance-insight-grid"><div><Wrench size={17}/><span>Total requests</span><strong>{tickets.length}</strong></div><div><CheckCircle2 size={17}/><span>Resolved work</span><strong>{maintenanceClosed}</strong></div><div><AlertTriangle size={17}/><span>Active actions</span><strong>{maintenanceOpen.length}</strong></div><div><ClipboardList size={17}/><span>Most frequent</span><strong>{mostFrequentCategory?statusLabel(mostFrequentCategory[0]):'—'}</strong><small>{mostFrequentCategory?`${mostFrequentCategory[1]} recorded`: 'No service recorded'}</small></div></div></section>
    <section className="tn-maintenance-history"><div className="tn-spread"><div><h2>Maintenance history</h2><p>All recorded service activity for this tenant and unit.</p></div><span className="tn-pill">{tickets.length} records</span></div><div className="tn-history-timeline">{tickets.length?tickets.slice().sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).map(ticket=><article key={ticket.id}><span className="tn-history-dot"/><div><div className="tn-spread"><strong>{ticket.title}</strong><span className="tn-pill">{statusLabel(ticket.status)}</span></div><p>{statusLabel(ticket.category)} · {ticket.description}</p><small>{new Date(ticket.createdAt).toLocaleString()}</small></div></article>):<p>No maintenance history is recorded yet.</p>}</div></section>
    {!visible.length&&<div className="tn-empty-action"><p>No condition observations match this filter.</p><button onClick={()=>setFilter('all')}>Show all observations</button></div>}
  </Panel>;
}

export function TenantLifecycle({data,go}:{data:Overview;go:(page:string)=>void}) {
  const labels:Record<string,string>={REGISTRATION:'Registration',APPLICATION_SUBMITTED:'Application submitted',LEASE_ACTIVATED:'Lease activated',MOVE_IN_INSPECTION:'Move-in inspection',ACTIVE_TENANCY:'Active tenancy',MOVE_OUT_INSPECTION:'Move-out inspection',KEY_HANDOVER:'Key handover',TENANCY_CLOSED:'Tenancy closed'};
  const fallback:LifecycleEvent[]=data.lease?[
    {id:'registration',eventType:'REGISTRATION',eventAt:data.lease.startOn,status:'COMPLETED',note:'Tenant profile registered and identity record created.'},
    {id:'lease',eventType:'LEASE_ACTIVATED',eventAt:data.lease.startOn,status:'COMPLETED',note:'Contract and deposit verified; tenancy activated.'},
    {id:'move-in',eventType:'MOVE_IN_INSPECTION',eventAt:data.lease.startOn,status:'COMPLETED',note:'Condition passport created for the move-in handover.'},
    {id:'active',eventType:'ACTIVE_TENANCY',eventAt:data.lease.startOn,status:'CURRENT',note:'Active tenancy with payment, document and maintenance records.'},
    {id:'move-out',eventType:'MOVE_OUT_INSPECTION',eventAt:data.lease.endOn,status:'PLANNED',note:'Final condition inspection to be completed before handover.'},
    {id:'keys',eventType:'KEY_HANDOVER',eventAt:data.lease.endOn,status:'PLANNED',note:'Keys and access devices to be returned to the property team.'},
    {id:'closed',eventType:'TENANCY_CLOSED',eventAt:data.lease.endOn,status:'PLANNED',note:'Final balance, documents and closure confirmation.'},
  ]:[{id:'registration',eventType:'REGISTRATION',eventAt:new Date().toISOString(),status:'COMPLETED',note:'Tenant profile registered and ready for property discovery.'}];
  const events=data.lifecycle?.length?data.lifecycle:fallback;
  const current=events.find(event=>event.status==='CURRENT')??events.find(event=>event.status==='PLANNED')??events[events.length-1];
  const [selectedId,setSelectedId]=useState(current?.id??'');
  const selected=events.find(event=>event.id===selectedId)??current;
  const completed=events.filter(event=>event.status==='COMPLETED').length;
  const progress=events.length?Math.round(((completed+(current?.status==='CURRENT'?1:0))/events.length)*100):0;
  const openTickets=data.tickets.filter(ticket=>!['OWNER_CLOSED','COMPLETED','CLOSED'].includes(ticket.status)).length;
  const conditionPending=data.conditions.filter(condition=>!condition.response).length;
  const readiness=[
    ['Move-in condition passport',data.conditions.length>0&&conditionPending===0],
    ['Maintenance cleared for handover',openTickets===0],
    ['Tenant documents available',data.documents.length>0],
  ] as const;
  const readyCount=readiness.filter(item=>item[1]).length;
  const download=()=>exportFile('kaizen-tenancy-lifecycle.txt',['KAIZEN TENANCY LIFECYCLE RECORD','',`Tenant: ${data.profile.displayName}`,`Generated: ${new Date().toISOString()}`,'',...events.map(event=>`- ${labels[event.eventType]??statusLabel(event.eventType)} | ${event.eventAt} | ${event.status} | ${event.note}`),'',`Move-out readiness: ${readyCount}/${readiness.length}`,...readiness.map(item=>`- ${item[0]}: ${item[1]?'READY':'REVIEW REQUIRED'}`)].join('\n'),'text/plain;charset=utf-8');
  return <section className="tn-lifecycle-panel"><div className="tn-lifecycle-header"><div><small>Complete tenancy record</small><h2>From registration to key handover</h2><p>Follow every milestone before move-in, during the tenancy and through final closure.</p></div><div className="tn-lifecycle-progress"><strong>{progress}%</strong><span>{labels[current?.eventType??'']??'Lifecycle progress'}</span></div></div><div className="tn-lifecycle-summary"><div><span>Current stage</span><strong>{labels[current?.eventType??'']??'Not started'}</strong></div><div><span>Completed milestones</span><strong>{completed}/{events.length}</strong></div><div><span>Move-out readiness</span><strong>{readyCount}/{readiness.length}</strong></div></div><div className="tn-lifecycle-timeline">{events.map((event,index)=><button key={event.id} className={'tn-lifecycle-event '+event.status.toLowerCase()+(selected?.id===event.id?' selected':'')} aria-pressed={selected?.id===event.id} onClick={()=>setSelectedId(event.id)}><span className="tn-lifecycle-marker">{event.status==='COMPLETED'?'✓':index+1}</span><span><strong>{labels[event.eventType]??statusLabel(event.eventType)}</strong><small>{event.status==='CURRENT'?'Current stage':event.status==='PLANNED'?'Planned':'Completed'} · {new Date(event.eventAt).toLocaleDateString()}</small></span></button>)}</div>{selected&&<div className="tn-lifecycle-detail"><div><small>{selected.status==='PLANNED'?'Next planned milestone':'Lifecycle milestone'}</small><h3>{labels[selected.eventType]??statusLabel(selected.eventType)}</h3><p>{selected.note}</p></div><span className={'tn-pill '+(selected.status==='CURRENT'?'tn-blue':selected.status==='PLANNED'?'tn-amber':'tn-green')}>{selected.status==='CURRENT'?'In progress':selected.status==='PLANNED'?'Planned':'Completed'}</span></div>}<div className="tn-lifecycle-footer"><div><strong>Move-out readiness</strong><div className="tn-readiness-list">{readiness.map(item=><span className={item[1]?'ready':''} key={item[0]}>{item[1]?'✓':'○'} {item[0]}</span>)}</div></div><div className="tn-actions"><button onClick={download}>Download lifecycle record</button>{data.lease&&<button onClick={()=>go('condition')}>Review condition passport</button>}</div></div></section>;
}

export function Leasing({data,go}:{data:Overview;go:(page:string)=>void}) {
  const [tab,setTab]=useState('contracts');
  const submitted=data.reservations.filter(row=>row.applicationSubmitted);
  const daysRemaining=data.lease?Math.ceil((Date.parse(data.lease.endOn+'T23:59:59Z')-Date.now())/86400000):null;
  const leaseStatus=!data.lease?'Application journey':daysRemaining!==null&&daysRemaining<0?'Expired':daysRemaining!==null&&daysRemaining<=60?'Renewal approaching':'Active tenancy';
  const steps=['Apply for the unit','Complete identity and document review','Review and sign the tenancy agreement','Receive verified deposit and final approval','Activate the tenancy','Review the move-in condition passport'];
  const completedSteps=data.lease?5:submitted.length?2:0;
  return <Panel title="Leasing, Reservations & Tenant Onboarding">
    <TenantLifecycle data={data} go={go}/>
    <section className="tn-leasing-hero"><div><small>Tenancy journey</small><h2>{leaseStatus}</h2><p>{data.lease?`${data.lease.residence} · Unit ${data.lease.unit} · Contract ${data.lease.contract}`:'Choose a home and follow every step to activation.'}</p></div>
      <div className="tn-leasing-status"><strong>{data.lease?`${Math.max(daysRemaining??0,0)} days`:`${completedSteps}/${steps.length}`}</strong><span>{data.lease?'until lease expiry':'journey complete'}</span></div></section>
    <div className="tn-leasing-kpis"><div><span>Applications</span><strong>{submitted.length}</strong></div><div><span>Documents</span><strong>{data.documents.length}</strong></div><div><span>Reservations</span><strong>{data.reservations.length}</strong></div><div><span>Next action</span><strong>{data.lease?'Renewal review':'Choose a home'}</strong></div></div>
    <div className="tn-actions tn-leasing-nav">
      <button aria-pressed={tab==='contracts'} onClick={()=>setTab('contracts')}>Contracts &amp; Leasing Flow</button>
      <button aria-pressed={tab==='onboarding'} onClick={()=>setTab('onboarding')}>Onboarding Checklist</button>
      <button onClick={()=>go('wishlist')}>Reservations / Locking</button>
      <button onClick={()=>go('discovery')}>Discovery &amp; Wishlist</button>
    </div>
    {tab==='contracts'&&<div className="tn-row tn-leasing-detail">
      <h3><ClipboardList size={16}/> {data.lease?data.lease.contract:'No active contract'}</h3>
      {data.lease&&<p>{data.lease.residence} · {data.lease.unit} · {data.lease.startOn} to {data.lease.endOn}</p>}
      <p>The leasing team verifies the contract, deposit and final approval before tenancy activation.</p>
      {data.lease&&<div className="tn-detail-list"><div><dt>Property</dt><dd>{data.lease.propertyCode}</dd></div><div><dt>Monthly rent</dt><dd>{money(data.lease.currency,data.lease.monthlyRent)}</dd></div><div><dt>Lease status</dt><dd>{statusLabel(data.lease.status)}</dd></div><div><dt>Expiry</dt><dd>{data.lease.endOn}</dd></div></div>}
      <div className="tn-actions"><button onClick={()=>go('documents')}>Open documents</button><button onClick={()=>go('condition')}>Review condition passport</button></div>
    </div>}
    {tab==='onboarding'&&submitted.map(row=><div key={row.id} className="tn-row">
      <h3>{row.title} · {row.code}</h3><p>Application submitted · Awaiting leasing team review</p>
    </div>)}
    {tab==='onboarding'&&<ol className="tn-steps">
      {steps.map((step,index)=><li className={index<completedSteps?'complete':index===completedSteps?'current':''} key={step}><span>{index<completedSteps?'✓':index+1}</span><div><strong>{step}</strong><small>{index<completedSteps?'Completed':index===completedSteps?'Next step':'Waiting for the previous step'}</small></div></li>)}
    </ol>}
  </Panel>;
}

export function Feedback({data,run}:{data:Overview;run:Run}) {
  const [rating,setRating]=useState(0);
  const [hoveredRating,setHoveredRating]=useState(0);
  const [comment,setComment]=useState('');
  const [submitted,setSubmitted]=useState(false);
  const feedbackCount=data.feedback.length;
  const average=feedbackCount?Number((data.feedback.reduce((sum,item)=>sum+item.rating,0)/feedbackCount).toFixed(1)):0;
  const positiveCount=data.feedback.filter(item=>item.rating>=4).length;
  const mood=average>=4.5?'Excellent':average>=4?'Strong':average>=3?'Mixed':feedbackCount?'Needs attention':'Not rated yet';
  const ratingLabels:Record<number,string>={1:'Very poor',2:'Needs improvement',3:'Okay',4:'Good',5:'Excellent'};
  const activeRating=hoveredRating||rating;
  const sortedFeedback=data.feedback.slice().sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!rating||!comment.trim()) return;
    void run(()=>tenantApi.feedback(rating,comment.trim()),'Thank you. Your feedback has been recorded.')
      .then(ok=>{if(ok){setRating(0);setHoveredRating(0);setComment('');setSubmitted(true);}});
  }
  return <Panel title="Feedback & Tenant Voice">
    <section className="tn-feedback-hero"><div><small>Make the experience better</small><h2>Your voice shapes your home</h2><p>Share what is working and where we can improve. Your feedback helps the leasing and property teams act with confidence.</p></div><div className="tn-feedback-hero-icon"><HeartHandshake size={30}/><span>{feedbackCount?'Thank you for helping us improve':'Your first review starts the conversation'}</span></div></section>
    <div className="tn-feedback-kpis"><div><span>Average rating</span><strong>{average?`${average}/5`:'—'}</strong><small>{mood}</small></div><div><span>Feedback shared</span><strong>{feedbackCount}</strong><small>{feedbackCount?'Across your tenancy':'No feedback yet'}</small></div><div><span>Positive experiences</span><strong>{positiveCount}</strong><small>{feedbackCount?`${Math.round((positiveCount/feedbackCount)*100)}% rated 4 or 5`: 'Waiting for your first rating'}</small></div></div>
    {data.lease?<div className="tn-feedback-layout"><form className="tn-feedback-form" onSubmit={submit}>
      <div className="tn-feedback-form-heading"><div><h3>Share a quick review</h3><p>It takes less than a minute and gives the team a clear signal.</p></div><MessageCircle size={20}/></div>
      <fieldset className="tn-rating-field"><legend>How would you rate your experience?</legend><div className="tn-star-rating" onMouseLeave={()=>setHoveredRating(0)}>{[1,2,3,4,5].map(value=><button key={value} type="button" className={value<=activeRating?'selected':''} onMouseEnter={()=>setHoveredRating(value)} onFocus={()=>setHoveredRating(value)} onBlur={()=>setHoveredRating(0)} onClick={()=>setRating(value)} aria-label={`${value} out of 5: ${ratingLabels[value]}`}><Star size={28} fill={value<=activeRating?'currentColor':'none'}/></button>)}</div><div className="tn-rating-caption">{activeRating?ratingLabels[activeRating]:'Select a rating'}</div></fieldset>
      <label className="tn-feedback-comment"><span>Tell us more <small>{comment.length}/1200</small></span><textarea value={comment} onChange={event=>setComment(event.target.value)} required maxLength={1200} rows={5} placeholder={rating>=4?'What made your experience work well?':'What could we improve for you?'}/></label>
      <div className="tn-feedback-form-footer"><span>Your feedback is linked to your active tenancy.</span><button className="primary" disabled={!rating||!comment.trim()}>{submitted?'Submit another':'Submit feedback'}</button></div>
      {submitted&&<p className="tn-feedback-success" role="status">Thanks for sharing. You can submit another review whenever you are ready.</p>}
    </form><aside className="tn-feedback-guide"><h3>Make it useful</h3><p>The most helpful feedback includes a specific moment, service, or improvement you would like to see.</p><div><strong>Examples</strong><span>“The maintenance update was clear and timely.”</span><span>“I would like more notice before scheduled visits.”</span></div><small>We use your feedback to improve service quality and tenant communication.</small></aside></div>:<div className="tn-feedback-locked"><MessageCircle size={22}/><div><h3>Feedback unlocks after tenancy activation</h3><p>Once your tenancy is active, you can rate the experience and share comments with the property team.</p></div></div>}
    <section className="tn-feedback-history"><div className="tn-spread"><div><h3>Your feedback history</h3><p>Review the signals you have shared with the team.</p></div><span className="tn-pill">{feedbackCount} {feedbackCount===1?'review':'reviews'}</span></div>{sortedFeedback.length?sortedFeedback.map(item=><article className="tn-feedback-entry" key={item.id}><div className="tn-spread"><div className="tn-entry-stars" aria-label={`${item.rating} out of 5`}>{[1,2,3,4,5].map(value=><Star key={value} size={14} fill={value<=item.rating?'currentColor':'none'}/>)}</div><small>{new Date(item.createdAt).toLocaleDateString()}</small></div><p>{item.comment}</p></article>):<div className="tn-feedback-empty"><Star size={20}/><p>Your submitted feedback will appear here as a private history.</p></div>}</section>
  </Panel>;
}

export function ContactTeam({data,run,rtl}:{data:Overview;run:Run;rtl:boolean}) {
  const [open,setOpen]=useState(false);
  const [recipientType,setRecipientType]=useState<'PROPERTY_AGENT'|'PROPERTY_OWNER'>('PROPERTY_AGENT');
  const [category,setCategory]=useState('GENERAL');
  const [urgency,setUrgency]=useState('NORMAL');
  const [ticketId,setTicketId]=useState('');
  const [subject,setSubject]=useState('');
  const [message,setMessage]=useState('');
  const text=(value:string)=>localizedText(value,rtl);
  const submit=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();if(!subject.trim()||!message.trim())return;void run(()=>tenantApi.contact({recipientType,category,urgency,ticketId:ticketId||null,subject:subject.trim(),message:message.trim()}),'Your message has been routed to the property team.').then(ok=>{if(ok){setOpen(false);setSubject('');setMessage('');setTicketId('');setUrgency('NORMAL');setCategory('GENERAL');}});};
  const requests=data.contactRequests??[];
  const locked=!data.lease;
  if(locked) return <section className="tn-contact-center"><div className="tn-spread"><div><small>Direct property communication</small><h2>Contact your property team</h2><p>Support requests become available as soon as a tenancy is activated.</p></div><span className="tn-pill">Pre-tenancy</span></div><div className="tn-contact-locked"><ShieldCheck size={18}/><div><strong>Support opens with an active tenancy</strong><span>After lease activation, you can send tracked requests to the assigned agent or property owner and follow every update here.</span></div></div></section>;
  return <section className="tn-contact-center"><div className="tn-spread"><div><small>Direct property communication</small><h2>Contact your property team</h2><p>Send a tracked request to your assigned property agent or property owner when something needs attention.</p></div><button className="primary" onClick={()=>setOpen(value=>!value)}>{open?'Close composer':'Notify agent or owner'}</button></div>{open&&<form className="tn-contact-form" onSubmit={submit}><div className="tn-contact-form-grid"><label>Recipient<select value={recipientType} onChange={event=>setRecipientType(event.target.value as typeof recipientType)}><option value="PROPERTY_AGENT">Property agent</option><option value="PROPERTY_OWNER">Property owner</option></select></label><label>Topic<select value={category} onChange={event=>setCategory(event.target.value)}><option value="GENERAL">General question</option><option value="MAINTENANCE">Maintenance</option><option value="LEASING">Lease &amp; renewal</option><option value="PAYMENTS">Payments &amp; statements</option><option value="MOVE_OUT">Move-out &amp; key handover</option></select></label><label>Urgency<select value={urgency} onChange={event=>setUrgency(event.target.value)}><option value="NORMAL">Normal</option><option value="URGENT">Urgent attention</option></select></label><label>Related request (optional)<select value={ticketId} onChange={event=>setTicketId(event.target.value)}><option value="">No related maintenance request</option>{data.tickets.map(ticket=><option value={ticket.id} key={ticket.id}>{ticket.title}</option>)}</select></label></div><label>Subject<input required maxLength={140} value={subject} onChange={event=>setSubject(event.target.value)} placeholder="What do you need help with?"/></label><label>Message<textarea required maxLength={1800} rows={4} value={message} onChange={event=>setMessage(event.target.value)} placeholder="Explain the situation and the outcome you need."/><small className="tn-contact-counter">{message.length}/1800</small></label><div className="tn-contact-form-footer"><span><ShieldCheck size={14}/> Your request is linked to the active tenancy and kept in the communication history.</span><button className="primary" disabled={!subject.trim()||!message.trim()}>Send tracked request</button></div></form>}{requests.length>0&&<div className="tn-contact-history"><div className="tn-spread"><h3>Communication history</h3><span className="tn-pill">{requests.length} {requests.length===1?'request':'requests'}</span></div>{requests.slice(0,4).map(request=><article key={request.id}><div className="tn-spread"><div><strong>{request.subject}</strong><small>To {request.recipientName} · {statusLabel(request.category)} · {new Date(request.createdAt).toLocaleDateString()}</small></div><span className={'tn-pill '+(request.urgency==='URGENT'?'tn-red':'')}>{statusLabel(request.status)}</span></div><p>{request.message}</p></article>)}</div>}</section>;
}

function notificationMeta(notice:Notice) {
  const source=(notice.title+' '+notice.message).toLowerCase();
  if(source.includes('maintenance')||source.includes('service')) return {category:'Maintenance',destination:'maintenance',action:'Open maintenance'};
  if(source.includes('reservation')||source.includes('hold')) return {category:'Reservations',destination:'wishlist',action:'Open reservations'};
  if(source.includes('lease')||source.includes('renewal')||source.includes('application')) return {category:'Leasing',destination:'leasing',action:'Open leasing'};
  return {category:'General',destination:'dashboard',action:'Open dashboard'};
}

export function Notifications({data,run,go,rtl}:{data:Overview;run:Run;go:(page:string)=>void;rtl:boolean}) {
  const notices=data.notices;
  const [filter,setFilter]=useState<'all'|'unread'|'read'>('all');
  const [category,setCategory]=useState('all');
  const [query,setQuery]=useState('');
  const text=(value:string)=>localizedText(value,rtl);
  const unread=notices.filter(notice=>!notice.seen);
  const categories=Array.from(new Set(notices.map(notice=>notificationMeta(notice).category)));
  const visible=notices.filter(notice=>{
    const meta=notificationMeta(notice);
    const matchesFilter=filter==='all'||(filter==='unread'&&!notice.seen)||(filter==='read'&&notice.seen);
    const haystack=(notice.title+' '+notice.message).toLowerCase();
    return matchesFilter&&(category==='all'||meta.category===category)&&haystack.includes(query.trim().toLowerCase());
  });
  const markAll=()=>{if(unread.length)void run(()=>Promise.all(unread.map(notice=>tenantApi.seen(notice.id))).then(()=>undefined),'All notifications marked as read.');};
  const openNotice=async (notice:Notice)=>{
    const meta=notificationMeta(notice);
    if(!notice.seen){const ok=await run(()=>tenantApi.seen(notice.id),'Notification marked as read.');if(!ok)return;}
    go(meta.destination);
  };
  const icon=(categoryName:string)=>categoryName==='Maintenance'?<Wrench size={18}/>:categoryName==='Reservations'?<Inbox size={18}/>:categoryName==='Leasing'?<ClipboardList size={18}/>:<Bell size={18}/>;
  return <Panel title="Notifications">
    <ContactTeam data={data} run={run} rtl={rtl}/>
    <section className="tn-notification-hero"><div><small>Stay ahead of your tenancy</small><h2>Everything important, in one place</h2><p>Prioritised updates about reservations, leasing, maintenance and the next action available to you.</p></div><div className="tn-notification-hero-count"><strong>{unread.length}</strong><span>{unread.length===1?'unread update':'unread updates'}</span></div></section>
    <div className="tn-notification-kpis"><div><span>Unread</span><strong>{unread.length}</strong><small>{unread.length?'Needs your attention':'You are all caught up'}</small></div><div><span>Total updates</span><strong>{notices.length}</strong><small>Across your tenancy journey</small></div><div><span>Read</span><strong>{notices.length-unread.length}</strong><small>Already reviewed</small></div></div>
    <div className="tn-notification-toolbar"><div className="tn-notification-filters"><button className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>All <strong>{notices.length}</strong></button><button className={filter==='unread'?'active':''} onClick={()=>setFilter('unread')}>Unread <strong>{unread.length}</strong></button><button className={filter==='read'?'active':''} onClick={()=>setFilter('read')}>Read <strong>{notices.length-unread.length}</strong></button></div><label className="tn-search tn-notification-search"><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search notifications" aria-label="Search notifications"/></label><select value={category} onChange={event=>setCategory(event.target.value)} aria-label="Filter notifications by category"><option value="all">All categories</option>{categories.map(item=><option key={item} value={item}>{item}</option>)}</select><button className="tn-notification-mark-all" disabled={!unread.length} onClick={markAll}><CheckCheck size={15}/> Mark all as read</button></div>
    <div className="tn-notification-list">{visible.map(notice=>{const meta=notificationMeta(notice);return <article className={'tn-notification-card '+(!notice.seen?'unread':'')} key={notice.id}><div className={'tn-notification-icon '+meta.category.toLowerCase()}>{icon(meta.category)}</div><div className="tn-notification-content"><div className="tn-spread tn-notification-heading"><div className="tn-actions"><span className="tn-pill">{text(meta.category)}</span>{!notice.seen&&<span className="tn-notification-new">New</span>}</div>{notice.seen&&<span className="tn-notification-read">Read</span>}</div><h3>{text(notice.title)}</h3><p>{text(notice.message)}</p><div className="tn-notification-actions">{!notice.seen&&<button onClick={()=>void run(()=>tenantApi.seen(notice.id),'Notification marked as read.')}>Mark as read</button>}<button className="tn-link" onClick={()=>void openNotice(notice)}>{text(meta.action)} <span aria-hidden="true">→</span></button></div></div></article>})}</div>
    {!visible.length&&<div className="tn-notification-empty"><Bell size={22}/><div><h3>No notifications match this view</h3><p>Try another filter or clear the search to see your updates.</p><button onClick={()=>{setFilter('all');setCategory('all');setQuery('');}}>Show all notifications</button></div></div>}
  </Panel>;
}
