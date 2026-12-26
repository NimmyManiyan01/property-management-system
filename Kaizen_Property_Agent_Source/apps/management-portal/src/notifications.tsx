'use client';

import { useMemo,useState } from 'react';
import { AlertTriangle, ArrowUpRight, BellRing, Building2, CalendarClock, CheckCheck, CheckCircle2, ClipboardCheck, Clock3, Mail, MessageSquare, ShieldAlert, Wrench } from 'lucide-react';
import { api,label,type Kind,type Models,type Run,type TenantContactRequest } from './api';

type NotificationTarget = 'maintenance'|'leasing'|'documents'|'health'|'directory'|'vacancy';
type NoticeFilter = 'ALL'|'UNREAD'|'ATTENTION'|'CONTACTS';

const nextContactStatus: Record<string,{status:string;label:string}> = {
  OPEN:{status:'IN_REVIEW',label:'Start review'},
  IN_REVIEW:{status:'RESPONDED',label:'Mark responded'},
  RESPONDED:{status:'CLOSED',label:'Close request'},
};

function daysUntil(date?: string) {
  if (!date) return null;
  return Math.ceil((Date.parse(`${date}T23:59:59`)-Date.now())/86400000);
}

function dueLabel(date?: string) {
  const days=daysUntil(date);
  if (days===null) return 'No due date';
  if (days<0) return `${Math.abs(days)} day${Math.abs(days)===1?'':'s'} overdue`;
  if (days===0) return 'Due today';
  if (days===1) return 'Due tomorrow';
  return `Due in ${days} days`;
}

function destination(kind?: Kind): { target:NotificationTarget; tab?:Kind; label:string } {
  if (kind==='WORK_ORDER') return {target:'maintenance',label:'maintenance'};
  if (kind==='BUILDING_ASSET') return {target:'health',label:'Building Health'};
  if (kind==='DOCUMENT'||kind==='FINANCE') return {target:'documents',label:'documents'};
  if (kind==='MANDATE') return {target:'directory',label:'owner mandates'};
  if (kind==='LEASE') return {target:'leasing',tab:'LEASE',label:'leasing'};
  return {target:'leasing',tab:kind,label:'leasing'};
}

function noticeIcon(kind?: Kind) {
  if (kind==='WORK_ORDER') return Wrench;
  if (kind==='BUILDING_ASSET') return Building2;
  if (kind==='DOCUMENT'||kind==='FINANCE') return ClipboardCheck;
  if (kind==='LEASE') return CalendarClock;
  return BellRing;
}

export function NotificationsCenter({notices,contactRequests,run,dataText,open}: {
  notices:Models['Notice'][];
  contactRequests:TenantContactRequest[];
  run:Run;
  dataText:(value:string)=>string;
  open:(target:NotificationTarget,tab?:Kind)=>void;
}) {
  const [filter,setFilter]=useState<NoticeFilter>('ALL');
  const [query,setQuery]=useState('');
  const [kindFilter,setKindFilter]=useState('');
  const [expanded,setExpanded]=useState<string>();
  const unread=notices.filter(item=>!item.read);
  const overdue=notices.filter(item=>(daysUntil(item.dueOn)??1)<0);
  const dueSoon=notices.filter(item=>{const days=daysUntil(item.dueOn);return days!==null&&days>=0&&days<=7;});
  const urgentContacts=contactRequests.filter(item=>item.urgency==='URGENT'&&item.status!=='CLOSED').length;
  const kinds=Array.from(new Set(notices.map(item=>item.kind).filter(Boolean))).sort() as Kind[];
  const visible=useMemo(()=>[...notices].filter(item=>{
    const days=daysUntil(item.dueOn);
    const text=[item.title,item.kind,item.dueOn].join(' ').toLowerCase();
    const matchesQuery=text.includes(query.trim().toLowerCase());
    const matchesKind=!kindFilter||item.kind===kindFilter;
    const matchesFilter=filter==='ALL'||filter==='UNREAD'&&!item.read||filter==='ATTENTION'&&(days!==null&&days<=7);
    return matchesQuery&&matchesKind&&matchesFilter;
  }).sort((a,b)=>{
    const aDays=daysUntil(a.dueOn)??99999;const bDays=daysUntil(b.dueOn)??99999;
    return Number(!a.read)-Number(!b.read)||aDays-bDays;
  }),[notices,filter,query,kindFilter]);

  async function markVisibleRead() {
    const targets=visible.filter(item=>!item.read&&item.workId);
    if (!targets.length) return;
    await run(()=>Promise.all(targets.map(item=>api.markRead(item.workId??'',item.version??0))),`${targets.length} reminder${targets.length===1?'':'s'} marked as read.`);
  }

  return <div className="agent-notification-center">
    <section className="panel notification-command-center">
      <div className="notification-command-heading"><div><div className="eyebrow"><BellRing size={16}/> Operational command center</div><h2>Stay ahead of portfolio actions</h2><p>Prioritized reminders and tenant requests from your assigned properties, leasing pipeline, maintenance and building controls.</p></div><div className={'notification-health '+(overdue.length||urgentContacts?'attention':'healthy')}><strong>{overdue.length||urgentContacts?'Attention required':'Portfolio on track'}</strong><span>{overdue.length+urgentContacts} urgent item{overdue.length+urgentContacts===1?'':'s'}</span></div></div>
      <div className="notification-kpis"><button className={filter==='UNREAD'?'active':''} onClick={()=>setFilter('UNREAD')}><span><BellRing size={15}/> Unread</span><strong>{unread.length}</strong><small>Needs acknowledgement</small></button><button className={filter==='ATTENTION'?'active':''} onClick={()=>setFilter('ATTENTION')}><span><AlertTriangle size={15}/> Due soon</span><strong>{overdue.length+dueSoon.length}</strong><small>{overdue.length} overdue · {dueSoon.length} within 7 days</small></button><button className={filter==='CONTACTS'?'active':''} onClick={()=>setFilter('CONTACTS')}><span><MessageSquare size={15}/> Tenant messages</span><strong>{contactRequests.length}</strong><small>{urgentContacts} urgent request{urgentContacts===1?'':'s'}</small></button><button onClick={()=>setFilter('ALL')}><span><CheckCheck size={15}/> Read status</span><strong>{notices.length-unread.length}</strong><small>Reviewed reminders</small></button></div>
    </section>
    {filter==='CONTACTS'||contactRequests.length>0?<section className="panel notification-contact-panel"><div className="notification-section-heading"><div><div className="eyebrow"><MessageSquare size={15}/> Tenant communication</div><h2>Requests needing a response</h2><p>Respond to tenant messages linked to your assigned properties and units.</p></div><span className="badge gold">{contactRequests.length} request{contactRequests.length===1?'':'s'}</span></div>{contactRequests.length?<div className="notification-contact-list">{contactRequests.map(item=>{const action=nextContactStatus[item.status];return <article className={'notification-contact-card '+(item.urgency==='URGENT'?'urgent':'')} key={item.id}><div className="notification-contact-icon"><Mail size={17}/></div><div className="notification-contact-main"><div className="inline between"><div><h3>{dataText(item.subject)}</h3><p>{dataText(item.tenantName)} · {dataText(item.propertyCode)} / {dataText(item.unit)}</p></div><div className="inline compact"><span className="badge">{label(item.status)}</span>{item.urgency==='URGENT'&&<span className="badge red">Urgent</span>}</div></div><p className="notification-contact-message">{dataText(item.message)}</p><small>{item.recipientType==='PROPERTY_OWNER'?'For property owner':'For you as property agent'} · {new Date(item.createdAt).toLocaleString()}</small></div><div className="notification-contact-actions">{action&&<button onClick={()=>run(()=>api.updateContactRequest(item.id,action.status),'Tenant communication status updated.')}>{action.label} <ArrowUpRight size={14}/></button>}<button onClick={()=>open('maintenance')}><Wrench size={14}/> Property support</button></div></article>;})}</div>:<div className="notification-clear"><CheckCircle2 size={20}/><strong>No tenant messages</strong><span>New requests linked to your portfolio will appear here.</span></div>}</section>:null}
    {filter!=='CONTACTS'&&<section className="panel notification-reminders"><div className="notification-section-heading"><div><div className="eyebrow"><ShieldAlert size={15}/> Portfolio reminders</div><h2>Operational reminders</h2><p>Open a reminder to see its context and go directly to the correct workspace.</p></div><div className="notification-heading-actions"><button onClick={()=>void markVisibleRead()} disabled={!visible.some(item=>!item.read)}><CheckCheck size={14}/> Mark visible as read</button></div></div><div className="notification-toolbar"><div className="notification-filter-tabs"><button className={filter==='ALL'?'active':''} onClick={()=>setFilter('ALL')}>All <strong>{notices.length}</strong></button><button className={filter==='UNREAD'?'active':''} onClick={()=>setFilter('UNREAD')}>Unread <strong>{unread.length}</strong></button><button className={filter==='ATTENTION'?'active':''} onClick={()=>setFilter('ATTENTION')}>Needs attention <strong>{overdue.length+dueSoon.length}</strong></button></div><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search reminders..." aria-label="Search reminders"/><select value={kindFilter} onChange={event=>setKindFilter(event.target.value)} aria-label="Filter reminder type"><option value="">All types</option>{kinds.map(kind=><option key={kind} value={kind}>{label(kind)}</option>)}</select></div>{visible.length?<div className="notification-list">{visible.map(item=>{const id=item.workId??`${item.kind??'NOTICE'}-${item.title??'reminder'}-${item.dueOn??'undated'}`;const isOpen=expanded===id;const days=daysUntil(item.dueOn);const target=destination(item.kind);const Icon=noticeIcon(item.kind);const tone=days!==null&&days<0?'red':days!==null&&days<=7?'gold':'';return <article className={'notification-card '+(!item.read?'is-unread ':'')+(days!==null&&days<0?'is-overdue':'')} key={id}><button className="notification-card-head" onClick={()=>setExpanded(isOpen?undefined:id)} aria-expanded={isOpen}><span className={'notification-type-icon '+(tone||'blue')}><Icon size={17}/></span><span className="notification-card-copy"><span className="notification-card-title"><strong>{dataText(String(item.title??'Portfolio reminder'))}</strong>{!item.read&&<span className="badge green">New</span>}</span><small>{label(item.kind)} · {item.dueOn?`Due ${item.dueOn}`:'No date'}</small></span><span className="notification-card-status"><span className={'notification-due '+(tone||'')}>{dueLabel(item.dueOn)}</span><ArrowUpRight size={15}/></span></button>{isOpen&&<div className="notification-card-detail"><div><small>Operational context</small><strong>This reminder is connected to {target.label} and your assigned portfolio.</strong></div><div><small>Record status</small><strong>{item.read?'Acknowledged':'Awaiting acknowledgement'} · {label(item.kind)}</strong></div><div className="notification-detail-actions"><button className="primary" onClick={()=>open(target.target,target.tab)}>Open {target.label} <ArrowUpRight size={14}/></button>{!item.read&&<button onClick={()=>run(()=>api.markRead(item.workId??'',item.version??0),'Reminder marked as read.')}><CheckCheck size={14}/> Mark as read</button>}</div></div>}</article>;})}</div>:<div className="notification-clear"><CheckCircle2 size={20}/><strong>No reminders match this view</strong><span>Try another filter or search term.</span></div>}</section>}
  </div>;
}
