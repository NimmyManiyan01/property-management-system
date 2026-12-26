'use client';

import { useEffect, useState,type FormEvent } from 'react';
import { AlertTriangle, ArrowUpRight, BadgeCheck, CalendarDays, CheckCircle2, CircleDollarSign, ClipboardCheck, Clock3, History, Mail, Phone, Plus, RefreshCw, Search, ShieldCheck, Star, UserCheck, Wrench, XCircle } from 'lucide-react';
import { api,label,localTime,money,type Kind,type MaintenanceVendor,type MaintenanceWorkOrder,type Models,type Property,type Run,type Unit,type Work } from './api';

const moves: Partial<Record<Kind, Record<string,string[]>>> = {
  MANDATE:{OFFERED:['ACTIVE','DECLINED']},
  LISTING:{DRAFT:['IN_REVIEW','WITHDRAWN'],RETURNED:['IN_REVIEW','WITHDRAWN'],IN_REVIEW:['WITHDRAWN'],PUBLISHED:['WITHDRAWN']},
  ENQUIRY:{NEW:['QUALIFIED','LOST'],QUALIFIED:['CLOSED','LOST']},
  VIEWING:{SCHEDULED:['COMPLETED','NO_SHOW','CANCELLED']},
  OFFER:{DRAFT:['SUBMITTED','WITHDRAWN'],SUBMITTED:['WITHDRAWN']},
  ONBOARDING:{IN_PREPARATION:['READY_FOR_LEASING','CANCELLED']},
};
const workLabels: Record<string,string> = {
  ACTIVE:'Accept mandate', IN_REVIEW:'Submit to Company Admin', OFFERED:'Awaiting your response',
  SUBMITTED:'Submit to owner', READY_FOR_LEASING:'Send to leasing queue', VERIFIED:'Verified',
};

export function Badge({ value,due,kind }: { value?: string; due?: string; kind?: Kind }) {
  let style = 'badge';
  let text = label(value);
  const days = due ? Math.ceil((Date.parse(due)-Date.now())/86400000) : null;
  if (kind==='LEASE' && value==='ACTIVE' && days!==null) {
    if (days<0) { style+=' red'; text='Expired'; }
    else if (days<=30) { style+=' gold'; text='Expiring soon'; }
    else style+=' green';
  } else if (value && ['ACTIVE','COMPLETED','PUBLISHED','VERIFIED','ACCEPTED','READY','ASSIGNED','IN_PROGRESS','CLOSED'].includes(value)) {
    style+=' green';
  } else if (value && ['REJECTED','LOST','DECLINED','REVOKED','NO_SHOW'].includes(value)) {
    style+=' red';
  } else if (value && ['IN_REVIEW','SUBMITTED','AWAITING_OWNER','SERVICE_DUE','OFFERED','AWAITING_CLOSURE'].includes(value)) {
    style+=' gold';
  }
  return <span className={style}>{text || '—'}</span>;
}

type FormProps = { kind: Kind; properties: Property[]; units: Unit[]; work: Work[]; run: Run; close: () => void };
function WorkForm({kind,properties,units,work,run,close}:FormProps) {
  const requiresUnit=['LISTING','ENQUIRY','VIEWING','OFFER','ONBOARDING'].includes(kind);
  const options=requiresUnit ? properties.filter(p=>p.purpose==='RENT') : properties;
  const [property,setProperty]=useState(options[0]?.id ?? '');
  const [unit,setUnit]=useState('');
  const [validation,setValidation]=useState('');
  const needsParent=kind==='VIEWING'||kind==='OFFER'||kind==='ONBOARDING';
  const parentOptions=work.filter(row=>row.propertyId===property&&row.unitId===unit&&(kind==='ONBOARDING'
    ? row.kind==='OFFER'&&row.status==='ACCEPTED' : row.kind==='ENQUIRY'&&row.status==='QUALIFIED'));
  const propertyUnits=units.filter(item=>item.propertyId===property&&(!requiresUnit||item.occupancy==='VACANT'));
  const dateLabel=kind==='OFFER'?'Offer valid through':kind==='COMPLIANCE'?'Reference expiry date':'Follow-up / due date';

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation('');
    const data=new FormData(event.currentTarget);
    const time=String(data.get('appointment') ?? '');
    const market=options.find(p=>p.id===property)?.market;
    const offset=market==='DUBAI'?'+04:00':'+03:00';
    if (needsParent&&!data.get('parent')) { setValidation('Select a qualifying related record.'); return; }
    const input:Models['WorkInput']={
      propertyId:property,
      title:String(data.get('title')),
      note:String(data.get('note')||''),
      ...(unit?{ unitId:unit }:{}),
      ...(data.get('parent')?{ parentId:String(data.get('parent')) }:{}),
      ...(data.get('date')?{ dueOn:String(data.get('date')) }:{}),
      ...(time?{ appointmentAt:new Date(time+':00'+offset).toISOString() }:{}),
      ...(data.get('amount')?{ amount:Number(data.get('amount')) }:{}),
      ...(data.get('source')?{ source:String(data.get('source')) }:{}),
    };
    if(await run(()=>api.createWork(kind,input),label(kind)+' created.')) close();
  }

  return <form onSubmit={submit} className="panel form-panel">
    <div className="inline between"><h3>New {label(kind).toLowerCase()}</h3><button type="button" onClick={close}>Cancel</button></div>
    <div className="fields">
      <label>Property<select required value={property} onChange={e=>{setProperty(e.target.value);setUnit('');}}>
        <option value="">Select property</option>{options.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Unit{!requiresUnit&&' (optional)'}<select required={requiresUnit} value={unit} onChange={e=>setUnit(e.target.value)}>
        <option value="">Select unit</option>{propertyUnits.map(u=><option key={u.id} value={u.id}>{u.label}</option>)}</select></label>
      {needsParent&&<label>{kind==='ONBOARDING'?'Accepted offer':'Qualified enquiry'}<select key={unit} name="parent" required>
        <option value="">Select related record</option>{parentOptions.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></label>}
      <label>Title<input required name="title" maxLength={140}/></label>
      {kind==='VIEWING'?<label>Viewing time ({options.find(p=>p.id===property)?.market==='DUBAI'?'Dubai':'Qatar'})
        <input name="appointment" type="datetime-local" required/></label>
        :<label>{dateLabel}<input name="date" type="date" required={kind==='OFFER'||kind==='COMPLIANCE'}/></label>}
      {kind==='OFFER'&&<label>Monthly offer ({options.find(p=>p.id===property)?.currency})<input name="amount" type="number" min="0.01" step="0.01" max="999999999999.99" required/></label>}
      <label>{kind==='COMPLIANCE'?'Advertisement review reference':kind==='DOCUMENT'?'Private document reference':'Source (optional)'}
        <input name="source" required={kind==='COMPLIANCE'||kind==='DOCUMENT'} maxLength={120}/></label>
      <label className="wide">Notes<textarea name="note" maxLength={1800} rows={3}/></label>
    </div>
    {validation&&<p role="alert">{validation}</p>}
    <button className="primary" type="submit">Create {label(kind).toLowerCase()}</button>
  </form>;
}

export function WorkTable({ rows,run,vendors=[] }: { rows:Work[];run:Run;vendors?:MaintenanceVendor[] }) {
  const [open,setOpen]=useState<string>();
  const [maintenanceOpen,setMaintenanceOpen]=useState<string>();
  const [history,setHistory]=useState<Models['Audit'][]>([]);
  const [problem,setProblem]=useState('');
  const [loading,setLoading]=useState(false);

  async function show(id:string) {
    if (id===open) { setOpen(undefined); return; }
    setOpen(id); setProblem(''); setHistory([]); setLoading(true);
    try { setHistory(await api.history(id)); }
    catch(error) { setProblem(error instanceof Error?error.message:'History unavailable.'); }
    finally { setLoading(false); }
  }

  if (!rows.length) return <p className="empty panel">No records match this view.</p>;

  return <div className="panel rows">{rows.map(row=>{
    const id=row.id ?? '';
    const actions=row.kind ? moves[row.kind]?.[row.status ?? ''] ?? [] : [];
    return <article className="work-row" key={id}>
      <div className="inline between">
        <div><h3>{row.title}</h3><p>{row.propertyName} · {label(row.kind)}{row.source?' · '+row.source:''}</p></div>
        <Badge value={row.status} due={row.dueOn} kind={row.kind}/>
      </div>
      {row.note&&<p className="work-note">{row.note}</p>}
      <div className="inline">
        {row.appointmentAt?<small>{localTime(row.appointmentAt,row.currency)} local</small>:row.dueOn&&<small>Due {row.dueOn}</small>}
        {row.amount!=null&&<strong>{money(row.amount,row.currency)}</strong>}
      </div>
      {row.kind==='DOCUMENT'&&<div className="record-control-meta" aria-label="Document controls">
        <span><ClipboardCheck size={14}/> Controlled reference</span>
        {row.source&&<span>Reference {row.source}</span>}
        <span><ShieldCheck size={14}/> Company document service</span>
      </div>}
      {row.kind==='FINANCE'&&<div className="record-control-meta" aria-label="Statement controls">
        <span><CircleDollarSign size={14}/> Statement record</span>
        {row.source&&<span>Source {row.source}</span>}
        <span><ShieldCheck size={14}/> Audit history enabled</span>
      </div>}
      <div className="inline work-actions">
        {actions.map(action=><button key={action} onClick={()=>run(()=>api.move(id,action,row.version ?? 0),'Status updated.')}>
          {workLabels[action] ?? label(action)} <ArrowUpRight size={14}/></button>)}
        {row.kind==='WORK_ORDER'&&<button onClick={()=>setMaintenanceOpen(maintenanceOpen===id?undefined:id)} aria-expanded={maintenanceOpen===id}><Wrench size={14}/> {maintenanceOpen===id?'Close coordination':'Open coordination'}</button>}
        <button disabled={loading} onClick={()=>show(id)} aria-expanded={open===id}><History size={14}/> {row.kind==='DOCUMENT'?'Review record':'History'}</button>
      </div>
      {maintenanceOpen===id&&<MaintenanceAssignmentPanel row={row} vendors={vendors} run={run}/>} 
      {open===id&&<ul className="history">
        {loading?<li>Loading history…</li>:problem?<li role="alert">{problem}</li>:history.length
          ?history.map((item,index)=><li key={index}>{label(item.action)} · {item.actor} · {item.createdAt?localTime(item.createdAt,row.currency):''}</li>)
          :<li>No changes recorded since import.</li>}
      </ul>}
    </article>;
  })}</div>;
}

function DocumentControlPanel({ rows, kind }: { rows: Work[]; kind: Kind }) {
  const isDocument = kind === 'DOCUMENT';
  const dueSoon = rows.filter(row => {
    if (!row.dueOn) return false;
    const days = Math.ceil((Date.parse(`${row.dueOn}T23:59:59`)-Date.now())/86400000);
    return days >= 0 && days <= 60;
  }).length;
  const overdue = rows.filter(row => {
    if (!row.dueOn) return false;
    return Date.parse(`${row.dueOn}T23:59:59`) < Date.now() && !['COMPLETED','CLOSED','WITHDRAWN'].includes(row.status ?? '');
  }).length;
  const currencies = Array.from(new Set(rows.map(row => row.currency).filter(Boolean)));
  const total = rows.reduce((sum,row) => sum + (row.amount ?? 0), 0);
  const totalLabel = currencies.length === 1 && total > 0 ? money(total,currencies[0]) : `${rows.length} record${rows.length===1?'':'s'}`;
  const title = isDocument ? 'Document control center' : 'Statement review center';
  const description = isDocument
    ? 'Keep approved document references, expiry dates and review history in one controlled workspace.'
    : 'Review property-linked statements with source references, amounts and a complete audit trail.';

  return <section className="panel document-control-panel" aria-labelledby="document-control-title">
    <div className="document-control-heading">
      <div>
        <div className="eyebrow"><ClipboardCheck size={15}/> {isDocument?'Controlled property records':'Property finance records'}</div>
        <h2 id="document-control-title">{title}</h2>
        <p>{description}</p>
      </div>
      <div className="document-control-status"><ShieldCheck size={18}/><strong>Audit-ready</strong><span>Agent workspace</span></div>
    </div>
    <div className="document-control-kpis">
      <div><span>{isDocument?'Documents':'Statements'}</span><strong>{rows.length}</strong><small>In this view</small></div>
      <div><span>{isDocument?'Expiring soon':'Total value'}</span><strong>{isDocument?dueSoon:totalLabel}</strong><small>{isDocument?'Next 60 days':'Linked records'}</small></div>
      <div><span>Needs attention</span><strong className={overdue?'attention':''}>{overdue}</strong><small>{overdue?'Follow-up required':'No overdue records'}</small></div>
    </div>
    <div className="document-control-guide" aria-label="Record control process">
      <div><span>1</span><strong>Register</strong><small>{isDocument?'Store the approved reference and due date.':'Keep the statement linked to its property source.'}</small></div>
      <div><span>2</span><strong>Review</strong><small>{isDocument?'Check the record before sharing or renewing.':'Review the value and source before follow-up.'}</small></div>
      <div><span>3</span><strong>Track</strong><small>Use history to keep every change and decision traceable.</small></div>
    </div>
    <div className="document-control-footnote"><ShieldCheck size={15}/><span>Agent access is controlled and read-only for approved references. Files remain in the company document service; this workspace tracks the record, source and audit history.</span></div>
  </section>;
}

function MaintenanceAssignmentPanel({row,vendors,run}: { row:Work;vendors:MaintenanceVendor[];run:Run }) {
  const [detail,setDetail]=useState<MaintenanceWorkOrder>();
  const [vendorId,setVendorId]=useState('');
  const [quote,setQuote]=useState('');
  const [sla,setSla]=useState('');
  const [note,setNote]=useState('');
  const [loading,setLoading]=useState(true);
  const [problem,setProblem]=useState('');

  async function load() {
    setLoading(true);setProblem('');
    try { setDetail(await api.maintenance(row.id??'')); }
    catch(error) { setProblem(error instanceof Error?error.message:'Work order details are unavailable.'); }
    finally { setLoading(false); }
  }
  useEffect(()=>{ void load(); },[row.id]);
  useEffect(()=>{
    if(!detail) return;
    setVendorId(detail.vendorId??vendors[0]?.id??'');
    setQuote(detail.quoteAmount==null?'':String(detail.quoteAmount));
    setSla(detail.slaDueOn??new Date(Date.now()+3*86400000).toISOString().slice(0,10));
    setNote(detail.proposalNote??'');
  },[detail?.workId]);

  async function propose(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!detail) return;
    const ok=await run(()=>api.proposeMaintenance(row.id??'',{
      vendorId,quoteAmount:Number(quote),slaDueOn:sla,note,version:detail.version,
    }),'Vendor proposal sent for owner approval.');
    if(ok) await load();
  }

  async function moveStatus(status:'IN_PROGRESS'|'AWAITING_CLOSURE') {
    if(!detail) return;
    const ok=await run(()=>api.maintenanceStatus(row.id??'',{status,version:detail.version}),
      status==='IN_PROGRESS'?'Work order started.':'Owner closure requested.');
    if(ok) await load();
  }

  if(loading) return <div className="maintenance-detail"><p>Loading work-order coordination...</p></div>;
  if(problem||!detail) return <div className="maintenance-detail"><p className="flash error" role="alert">{problem||'Work order details are unavailable.'}</p></div>;
  const vendor=vendors.find(item=>item.id===detail.vendorId);
  const activeAssignment=['ASSIGNED','IN_PROGRESS','AWAITING_CLOSURE','CLOSED'].includes(detail.assignmentStatus);
  const canPropose=!activeAssignment;
  const approvalClass=detail.closureStatus==='PENDING_OWNER'?'gold':detail.approvalStatus==='APPROVED'?'green':detail.approvalStatus==='REJECTED'?'red':'gold';
  const approvalLabel=detail.closureStatus==='PENDING_OWNER'?'Awaiting owner closure':detail.approvalStatus==='PENDING_OWNER'?'Awaiting owner approval':detail.approvalStatus==='NOT_REQUESTED'?'Proposal not started':label(detail.approvalStatus);
  const nextAction=detail.assignmentStatus==='ASSIGNED'?<button className="primary" onClick={()=>void moveStatus('IN_PROGRESS')}><Wrench size={15}/> Start work</button>
    :detail.assignmentStatus==='IN_PROGRESS'?<button className="primary" onClick={()=>void moveStatus('AWAITING_CLOSURE')}><CheckCircle2 size={15}/> Request closure</button>:null;
  return <section className="maintenance-detail" aria-label="Work order coordination">
    <div className="maintenance-detail-heading">
      <div><div className="eyebrow"><Wrench size={14}/> Work-order control center</div><h4>{detail.title}</h4><p>{detail.propertyName} · {detail.currency}</p></div>
      <span className={'badge '+approvalClass}>{approvalLabel}</span>
    </div>
    <div className="maintenance-progress">
      {['PROPOSED','APPROVED','IN_PROGRESS','AWAITING_CLOSURE'].map((stage,index)=>{
        const current=['PROPOSED',detail.approvalStatus==='APPROVED'?'APPROVED':detail.approvalStatus,detail.assignmentStatus,detail.assignmentStatus].includes(stage);
        const complete=['ASSIGNED','IN_PROGRESS','AWAITING_CLOSURE','CLOSED'].includes(detail.assignmentStatus)&&index<2;
        return <div className={current||complete?'complete':''} key={stage}><span>{current||complete?'✓':index+1}</span><small>{stage==='PROPOSED'?'Proposal':stage==='APPROVED'?'Owner approval':stage==='IN_PROGRESS'?'In progress':'Closure review'}</small></div>;
      })}
    </div>
    {detail.vendorId?<div className="maintenance-assigned-vendor"><div className="maintenance-vendor-icon"><UserCheck size={18}/></div><div><small>{detail.assignmentStatus==='PROPOSED'?'Proposed vendor':'Assigned vendor'}</small><strong>{detail.vendorCompany}</strong><span>{detail.vendorName} · {detail.vendorTrade}</span></div><div className="maintenance-vendor-metrics"><span><CircleDollarSign size={14}/> {detail.quoteAmount!=null?money(detail.quoteAmount,detail.currency):'Quote pending'}</span><span><CalendarDays size={14}/> SLA {detail.slaDueOn??'Not set'}</span></div></div>
      :<div className="maintenance-unassigned"><Clock3 size={17}/><span>No vendor has been proposed yet. Select a verified supplier below and send the proposal to the owner.</span></div>}
    {(detail.ownerNote||detail.closureNote)&&<div className={'maintenance-owner-note '+(detail.approvalStatus==='REJECTED'||detail.closureStatus==='REJECTED'?'rejected':'')}><XCircle size={15}/><span><strong>Owner feedback:</strong> {detail.ownerNote||detail.closureNote}</span></div>}
    {canPropose&&<form className="maintenance-proposal-form" onSubmit={propose}>
      <div className="inline between"><div><h5>{detail.approvalStatus==='REJECTED'?'Revise vendor proposal':'Prepare vendor proposal'}</h5><p>Choose the supplier, commercial quote and service-level deadline for owner review.</p></div><span className="badge">Agent action</span></div>
      <div className="fields">
        <label>Verified vendor<select required value={vendorId} onChange={event=>setVendorId(event.target.value)}><option value="">Select vendor</option>{vendors.filter(item=>item.verified).map(item=><option key={item.id} value={item.id}>{item.company} · {item.trade}</option>)}</select></label>
        <label>Quoted amount ({detail.currency})<input required type="number" min="0.01" step="0.01" value={quote} onChange={event=>setQuote(event.target.value)} placeholder="e.g. 850"/></label>
        <label>SLA / service due date<input required type="date" min={new Date().toISOString().slice(0,10)} value={sla} onChange={event=>setSla(event.target.value)}/></label>
        <label className="wide">Proposal note<textarea maxLength={1200} rows={2} value={note} onChange={event=>setNote(event.target.value)} placeholder="Explain the scope, response time or any owner decision needed."/></label>
      </div>
      <button className="primary" type="submit" disabled={!vendorId||!quote||!sla}><UserCheck size={15}/> {detail.approvalStatus==='REJECTED'?'Resubmit for owner approval':'Send for owner approval'}</button>
    </form>}
    {!canPropose&&(nextAction||detail.assignmentStatus==='AWAITING_CLOSURE')&&<div className="maintenance-next-action"><div><strong>Next operational action</strong><span>{detail.assignmentStatus==='ASSIGNED'?'Confirm the vendor has started the visit.':detail.assignmentStatus==='IN_PROGRESS'?'Record the service outcome and request owner closure.':'Closure request is waiting for owner approval.'}</span></div>{nextAction??<span className="badge gold">Owner review pending</span>}</div>}
    <div className="maintenance-timeline"><div className="inline between"><h5>Assignment history</h5><span>{detail.events.length} event{detail.events.length===1?'':'s'}</span></div>{detail.events.length?<ol>{detail.events.map((event,index)=><li key={`${event.createdAt}-${index}`}><span className="timeline-dot"/><div><strong>{label(event.eventType)}</strong><p>{event.note}</p><small>{event.actor} · {localTime(event.createdAt,detail.currency)}</small></div></li>)}</ol>:<p>No coordination events recorded yet.</p>}</div>
  </section>;
}

function VendorReviewPanel({ vendors,available }: { vendors: MaintenanceVendor[];available: boolean }) {
  const [query,setQuery]=useState('');
  const [trade,setTrade]=useState('ALL');
  const [selected,setSelected]=useState<string>();
  const normalized=query.trim().toLowerCase();
  const trades=Array.from(new Set(vendors.map(v=>v.trade))).sort();
  const matches=vendors.filter(v=>(trade==='ALL'||v.trade===trade)&&[v.name,v.company,v.trade,v.phone,v.email].join(' ').toLowerCase().includes(normalized));
  const verified=vendors.filter(v=>v.verified).length;
  const rated=vendors.filter(v=>v.rating!=null);
  const average=rated.length ? rated.reduce((sum,v)=>sum+(v.rating??0),0)/rated.length : 0;
  const tradeCount=new Set(vendors.map(v=>v.trade)).size;

  return <section className="panel vendor-review-panel" aria-labelledby="vendor-review-title">
    <div className="vendor-review-heading">
      <div>
        <div className="eyebrow"><ShieldCheck size={15}/> Property maintenance suppliers</div>
        <h2 id="vendor-review-title">Maintenance vendors</h2>
        <p>Review HVAC, plumbing, electrical and other property maintenance partners before coordinating work or recommending a supplier to the owner.</p>
      </div>
      <div className="vendor-review-count"><strong>{available?vendors.length:'—'}</strong><span>{available?'maintenance vendors':'Directory unavailable'}</span></div>
    </div>
    <div className="vendor-review-summary" aria-label="Property maintenance vendor summary">
      <div><BadgeCheck size={16}/><strong>{available?verified:'—'}</strong><span>{available?'Verified':'Connection status'}</span></div>
      <div><Star size={16}/><strong>{available?(average ? average.toFixed(1) : '—'):'—'}</strong><span>{available?'Average rating':'Awaiting backend'}</span></div>
      <div><ShieldCheck size={16}/><strong>{available?tradeCount:'—'}</strong><span>{available?'Trades covered':'Retry required'}</span></div>
    </div>
    {!available&&<div className="vendor-review-offline"><div className="vendor-offline-icon"><AlertTriangle size={22}/></div><div><h3>Maintenance vendor directory is offline</h3><p>The workspace is running, but Spring Boot is not returning the property-maintenance vendor list. Start the backend and retry; this is not an empty vendor directory.</p><div className="vendor-offline-actions"><code>GET /api/v1/agent/maintenance-vendors</code><button onClick={()=>window.location.reload()}><RefreshCw size={14}/> Retry connection</button></div></div></div>}
    <div className="maintenance-workflow-guide"><div><span>1</span><strong>Review</strong><small>Compare verified maintenance companies and trades.</small></div><div><span>2</span><strong>Propose</strong><small>Attach a quote and SLA date to the work order.</small></div><div><span>3</span><strong>Approve &amp; track</strong><small>Owner approval assigns the vendor and starts the audit trail.</small></div></div>
    {available&&<><label className="vendor-review-search"><Search size={17}/><span className="sr-only">Search property maintenance vendors</span>
      <input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search maintenance vendor, company or trade..." />
    </label>
    <div className="vendor-trade-filters" aria-label="Filter by maintenance trade"><button className={trade==='ALL'?'active':''} onClick={()=>setTrade('ALL')}>All trades</button>{trades.map(item=><button key={item} className={trade===item?'active':''} onClick={()=>setTrade(item)}>{item}</button>)}</div>
    {matches.length ? <div className="vendor-review-grid">{matches.map(vendor=>{
      const open=selected===vendor.id;
      return <article className="vendor-review-card" key={vendor.id}>
        <div className="vendor-card-top">
          <div className="vendor-avatar" aria-hidden="true">{vendor.company.split(/\s+/).map(word=>word[0]).join('').slice(0,2).toUpperCase()}</div>
          <div className="vendor-card-title"><h3>{vendor.company}</h3><p>{vendor.name}</p></div>
          {vendor.verified&&<span className="badge green"><BadgeCheck size={13}/> Verified</span>}
        </div>
        <div className="vendor-trade">{vendor.trade}</div>
        <div className="vendor-card-meta">
          <span><Star size={15} fill="currentColor"/> {vendor.rating!=null ? `${vendor.rating}/5` : 'Not rated'}</span>
          <span>{vendor.verified ? 'Admin-approved supplier' : 'Review required'}</span>
        </div>
        <div className="vendor-card-actions">
          {vendor.phone&&<a href={`tel:${vendor.phone}`}><Phone size={15}/> {vendor.phone}</a>}
          {vendor.email&&<a href={`mailto:${vendor.email}`}><Mail size={15}/> {vendor.email}</a>}
        </div>
        <button className="vendor-review-button" onClick={()=>setSelected(open?undefined:vendor.id)} aria-expanded={open}>
          {open?'Hide review':'Review maintenance vendor'} <ArrowUpRight size={15}/>
        </button>
        {open&&<div className="vendor-detail-note"><ShieldCheck size={15}/><span>Use this property-maintenance profile to compare trade coverage, service contacts and rating before seeking owner approval for assignment.</span></div>}
      </article>;
    })}</div> : <p className="vendor-empty">No property maintenance vendors match “{query}”.</p>}</>}
  </section>;
}

export function WorkflowPage({tabs,creatable=[],properties,units,work,run,initial,summary,tabLabels={},vendors,vendorDirectoryAvailable=true}: {
  tabs:Kind[];creatable?:Kind[];properties:Property[];units:Unit[];work:Work[];run:Run;initial?:Kind;summary?:string;tabLabels?:Partial<Record<Kind,string>>;vendors?:MaintenanceVendor[];vendorDirectoryAvailable?:boolean;
}) {
  const [kind,setKind]=useState<Kind>(initial??tabs[0]);
  const [creating,setCreating]=useState(false);
  const [filter,setFilter]=useState('');
  const [market,setMarket]=useState('');
  const rows=work.filter(row=>row.kind===kind&&(!market||row.currency===market)
    &&[row.title,row.propertyName,row.status,row.source].join(' ').toLowerCase().includes(filter.trim().toLowerCase()));
  const stageCounts=tabs.map(tab=>({tab,count:work.filter(row=>row.kind===tab).length}));
  const overdue=work.filter(row=>row.kind===kind&&row.dueOn&&Date.parse(row.dueOn)<Date.now()&&!['COMPLETED','CLOSED','WITHDRAWN'].includes(row.status??'')).length;
  const currentLabel=tabLabels[kind]??label(kind);
  return <>
    {summary&&<p className="intro">{summary}</p>}
    <div className="workflow-insights" aria-label="Leasing workflow overview">
      <div className="workflow-insight"><small>Current stage</small><strong>{currentLabel}</strong><span>{rows.length} record{rows.length===1?'':'s'}</span></div>
      <div className="workflow-insight"><small>Needs attention</small><strong>{overdue}</strong><span>{overdue?'Due date follow-up required':'No overdue records'}</span></div>
      <div className="workflow-stage-strip">{stageCounts.map(({tab,count})=><button key={tab} className={tab===kind?'active':''} onClick={()=>{setKind(tab);setCreating(false);}}><span>{tabLabels[tab]??label(tab)}</span><strong>{count}</strong></button>)}</div>
    </div>
    <div className="panel workflow-toolbar">
      <div className="inline" aria-label="Workflow records">{tabs.map(tab=><button className={kind===tab?'primary':''} key={tab}
        onClick={()=>{setKind(tab);setCreating(false);}}>{tabLabels[tab]??label(tab)}</button>)}</div>
      <div className="inline">
        <input aria-label="Filter records" placeholder="Filter records…" value={filter} onChange={e=>setFilter(e.target.value)}/>
        <select aria-label="Filter currency" value={market} onChange={e=>setMarket(e.target.value)}>
          <option value="">All markets</option><option>QAR</option><option>AED</option>
        </select>
        {creatable.includes(kind)&&<button className="primary" onClick={()=>setCreating(!creating)}><Plus size={16}/> New {label(kind).toLowerCase()}</button>}
      </div>
    </div>
    {creating&&<WorkForm key={kind} kind={kind} properties={properties} units={units} work={work} run={run} close={()=>setCreating(false)}/>}
    {kind==='WORK_ORDER'&&vendors&&<VendorReviewPanel vendors={vendors} available={vendorDirectoryAvailable}/>} 
    {(kind==='DOCUMENT'||kind==='FINANCE')&&<DocumentControlPanel rows={rows} kind={kind}/>} 
    {rows.length?<WorkTable rows={rows} run={run} vendors={vendors}/>:<section className="panel workflow-empty" role="status">
      <div className="workflow-empty-icon">＋</div><h2>No {currentLabel.toLowerCase()} records yet</h2>
      <p>Start this stage from the same workspace and keep the full lead-to-lease trail connected.</p>
      {creatable.includes(kind)&&<button className="primary" onClick={()=>setCreating(true)}><Plus size={16}/> Create {currentLabel.toLowerCase()}</button>}
      {!creatable.includes(kind)&&<p className="workflow-empty-hint">Records will appear here when the previous workflow stage is completed.</p>}
    </section>}
  </>;
}
