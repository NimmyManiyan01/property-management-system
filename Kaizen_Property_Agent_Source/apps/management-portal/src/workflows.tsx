'use client';

import { useState,type FormEvent } from 'react';
import { ArrowUpRight, History, Plus } from 'lucide-react';
import { api,label,localTime,money,type Kind,type Models,type Property,type Run,type Unit,type Work } from './api';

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
  } else if (value && ['ACTIVE','COMPLETED','PUBLISHED','VERIFIED','ACCEPTED','READY'].includes(value)) {
    style+=' green';
  } else if (value && ['REJECTED','LOST','DECLINED','REVOKED','NO_SHOW'].includes(value)) {
    style+=' red';
  } else if (value && ['IN_REVIEW','SUBMITTED','AWAITING_OWNER','SERVICE_DUE','OFFERED'].includes(value)) {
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

export function WorkTable({ rows,run }: { rows:Work[];run:Run }) {
  const [open,setOpen]=useState<string>();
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
      <div className="inline work-actions">
        {actions.map(action=><button key={action} onClick={()=>run(()=>api.move(id,action,row.version ?? 0),'Status updated.')}>
          {workLabels[action] ?? label(action)} <ArrowUpRight size={14}/></button>)}
        <button disabled={loading} onClick={()=>show(id)} aria-expanded={open===id}><History size={14}/> History</button>
      </div>
      {open===id&&<ul className="history">
        {loading?<li>Loading history…</li>:problem?<li role="alert">{problem}</li>:history.length
          ?history.map((item,index)=><li key={index}>{label(item.action)} · {item.actor} · {item.createdAt?localTime(item.createdAt,row.currency):''}</li>)
          :<li>No changes recorded since import.</li>}
      </ul>}
    </article>;
  })}</div>;
}

export function WorkflowPage({tabs,creatable=[],properties,units,work,run,initial,summary}: {
  tabs:Kind[];creatable?:Kind[];properties:Property[];units:Unit[];work:Work[];run:Run;initial?:Kind;summary?:string;
}) {
  const [kind,setKind]=useState<Kind>(initial??tabs[0]);
  const [creating,setCreating]=useState(false);
  const [filter,setFilter]=useState('');
  const [market,setMarket]=useState('');
  const rows=work.filter(row=>row.kind===kind&&(!market||row.currency===market)
    &&[row.title,row.propertyName,row.status,row.source].join(' ').toLowerCase().includes(filter.trim().toLowerCase()));
  return <>
    {summary&&<p className="intro">{summary}</p>}
    <div className="panel workflow-toolbar">
      <div className="inline" aria-label="Workflow records">{tabs.map(tab=><button className={kind===tab?'primary':''} key={tab}
        onClick={()=>{setKind(tab);setCreating(false);}}>{label(tab)}</button>)}</div>
      <div className="inline">
        <input aria-label="Filter records" placeholder="Filter records…" value={filter} onChange={e=>setFilter(e.target.value)}/>
        <select aria-label="Filter currency" value={market} onChange={e=>setMarket(e.target.value)}>
          <option value="">All markets</option><option>QAR</option><option>AED</option>
        </select>
        {creatable.includes(kind)&&<button className="primary" onClick={()=>setCreating(!creating)}><Plus size={16}/> New {label(kind).toLowerCase()}</button>}
      </div>
    </div>
    {creating&&<WorkForm key={kind} kind={kind} properties={properties} units={units} work={work} run={run} close={()=>setCreating(false)}/>}
    <WorkTable rows={rows} run={run}/>
  </>;
}
