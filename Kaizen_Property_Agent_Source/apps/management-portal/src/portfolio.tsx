'use client';

import { useState,type FormEvent } from 'react';
import { Building2, CheckCircle2, ChevronRight, MapPin, Plus, Search, ShieldCheck, SlidersHorizontal, TriangleAlert } from 'lucide-react';
import { api,label,money,vacantDays,type Market,type Models,type Property,type Run,type Unit,type Work } from './api';

export function Portfolio({properties,units,selected,select,run}: {
  properties:Property[];units:Unit[];selected?:string;select:(id:string)=>void;run:Run;
}) {
  const [adding,setAdding]=useState(false);
  const [addingUnit,setAddingUnit]=useState(false);
  const [query,setQuery]=useState('');
  const [market,setMarket]=useState('');
  const property=properties.find(p=>p.id===selected);
  const visibleProperties=properties.filter(p=>(!market||p.market===market)&&[p.name,p.district,p.address].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const vacantUnits=units.filter(unit=>unit.occupancy==='VACANT');
  const totalUnits=units.length;
  const occupiedUnits=units.filter(unit=>unit.occupancy==='OCCUPIED').length;
  const occupancyRate=totalUnits?Math.round((occupiedUnits/totalUnits)*100):0;
  const readinessBlocked=vacantUnits.filter(unit=>!unit.cleaning||!unit.mep||!unit.inspection).length;
  async function create(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const input:Models['PropertyInput']={
      name:String(data.get('name')), district:String(data.get('district')), address:String(data.get('address')),
      market:String(data.get('market')) as Market, type:String(data.get('type')) as Models['PropertyInput']['type'],
      purpose:String(data.get('purpose')) as Models['PropertyInput']['purpose'],
      latitude:Number(data.get('latitude')), longitude:Number(data.get('longitude')),
    };
    if(await run(async()=>{const result=await api.createProperty(input);select(result.id??'');},'Property draft created.')) setAdding(false);
  }
  async function createUnit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!property?.id) return;
    const data=new FormData(event.currentTarget);
    if(await run(()=>api.createUnit(property.id??'',{
      label:String(data.get('label')),beds:Number(data.get('beds')),areaSqm:Number(data.get('area')),
      monthlyRent:Number(data.get('rent')),
    }),'Unit added.')) setAddingUnit(false);
  }
  return <>
    <div className="inline between section-actions"><p className="intro">Manage assigned properties and rental units.</p>
      <button className="primary" onClick={()=>setAdding(!adding)}><Plus size={16}/> New property draft</button></div>
    <section className="portfolio-pulse panel">
      <div className="inline between"><div><small>Portfolio Pulse</small><h2>Operational readiness at a glance</h2><p>Find the next property or unit that needs attention.</p></div>
        <span className={'portfolio-status '+(readinessBlocked?'warning':'healthy')}>{readinessBlocked?<TriangleAlert size={16}/>:<ShieldCheck size={16}/>} {readinessBlocked?`${readinessBlocked} unit${readinessBlocked===1?'':'s'} need readiness work`:'Portfolio is operationally ready'}</span></div>
      <div className="portfolio-pulse-grid"><div><span>Properties</span><strong>{properties.length}</strong></div><div><span>Total units</span><strong>{totalUnits}</strong></div>
        <div><span>Occupied</span><strong>{occupiedUnits}</strong></div><div><span>Vacant</span><strong>{vacantUnits.length}</strong></div><div><span>Occupancy rate</span><strong>{occupancyRate}%</strong></div></div>
      <div className="portfolio-progress" aria-label={`Portfolio occupancy ${occupancyRate}%`}><span style={{width:`${occupancyRate}%`}}/></div>
    </section>
    {adding&&<form className="panel form-panel" onSubmit={create}>
      <div className="fields">
        <label>Property name<input name="name" maxLength={96} required/></label>
        <label>District<input name="district" maxLength={80} required/></label>
        <label>Market<select name="market"><option value="QATAR">Qatar</option><option value="DUBAI">Dubai</option></select></label>
        <label>Portfolio type<select name="type">{['RESIDENTIAL','COMMERCIAL','MIXED'].map(v=><option key={v} value={v}>{label(v)}</option>)}</select></label>
        <label>Purpose<select name="purpose">{['RENT','SALE','UPCOMING'].map(v=><option key={v} value={v}>{label(v)}</option>)}</select></label>
        <label>Address<input name="address" maxLength={220} required/></label>
        <label>Latitude<input type="number" name="latitude" min="-90" max="90" step="any" required/></label>
        <label>Longitude<input type="number" name="longitude" min="-180" max="180" step="any" required/></label>
      </div><button className="primary">Create draft</button>
    </form>}
    {property&&<section className="panel form-panel">
      <div className="inline between"><div><h2>{property.name}</h2><p><MapPin size={15}/> {property.address}</p></div>
        <button disabled={property.purpose!=='RENT'} onClick={()=>setAddingUnit(!addingUnit)}><Plus size={16}/> Add rental unit</button></div>
      {addingUnit&&property.purpose==='RENT'&&<form onSubmit={createUnit}>
        <div className="fields">
          <label>Unit label<input name="label" required maxLength={45}/></label>
          <label>Bedrooms<input name="beds" required type="number" min="0" max="50"/></label>
          <label>Area (m²)<input name="area" required type="number" min="0.01" step="0.01" max="99999999.99"/></label>
          <label>Monthly rent ({property.currency})<input name="rent" required type="number" min="0" step="0.01" max="999999999999.99"/></label>
        </div><button className="primary">Save unit</button>
      </form>}
      {units.filter(unit=>unit.propertyId===property.id).map(unit=><div className="inline between unit-line" key={unit.id}>
        <strong>{unit.label}</strong><span>{unit.areaSqm} m² · {label(unit.occupancy)}</span><span>{money(unit.monthlyRent,property.currency)}</span>
      </div>)}
      {!property.totalUnits&&<p className="empty">No units registered.</p>}
    </section>}
    <div className="portfolio-toolbar panel"><label className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search properties, districts or addresses…" aria-label="Search properties"/></label>
      <select value={market} onChange={e=>setMarket(e.target.value)} aria-label="Filter properties by market"><option value="">All markets</option><option value="QATAR">Qatar</option><option value="DUBAI">Dubai</option></select>
      <span className="portfolio-result-count">Showing {visibleProperties.length} of {properties.length}</span></div>
    <div className="tile-grid">
      {visibleProperties.map(p=><button className="panel portfolio-tile" key={p.id} aria-pressed={p.id===selected} onClick={()=>{select(p.id??'');setAddingUnit(false);}}>
        <Building2 size={22}/><strong>{p.name}</strong><small>{p.district} · {p.currency}</small>
        <span>{p.totalUnits} units · {p.availableUnits} vacant</span>
        <span className={'portfolio-health '+(p.availableUnits?'attention':'ready')}>{p.availableUnits?`${p.availableUnits} vacancy${p.availableUnits===1?'':'ies'} to work`:'Fully occupied'}</span>
      </button>)}
    </div>
    {!visibleProperties.length&&<p className="empty panel">No properties match the current search or market filter.</p>}
  </>;
}

function Readiness({unit,property,run,assistant}:{unit:Unit;property?:Property;run:Run;assistant:()=>void}) {
  const [checks,setChecks]=useState({cleaning:!!unit.cleaning,mep:!!unit.mep,inspection:!!unit.inspection});
  const complete=Object.values(checks).filter(Boolean).length;
  const days=vacantDays(unit);
  const blockers=(['cleaning','mep','inspection'] as const).filter(key=>!checks[key]);
  const risk=blockers.length?{label:'Readiness blocked',tone:'red'}:days>=45?{label:'High vacancy age',tone:'red'}:days>=30?{label:'Needs attention',tone:'gold'}:{label:'On track',tone:'green'};
  const nextAction=blockers.length?`Complete ${label(blockers[0])}`:days>=45?'Create listing or schedule viewing':days>=30?'Review pricing and promotion':'Keep unit market-ready';
  return <form className="panel form-panel readiness" onSubmit={event=>{
    event.preventDefault();
    void run(()=>api.readiness(unit.propertyId??'',unit.id??'',{...checks,version:unit.version??0}),'Readiness saved.');
  }}>
    <div className="readiness-header"><div><h3>{unit.label} · {property?.name}</h3>
      <p>{days} days vacant · {money(unit.monthlyRent,property?.currency)} / mo</p></div><div className="readiness-badges"><span className={'badge '+risk.tone}>{risk.label}</span><span className={'badge '+(complete===3?'green':'gold')}>{complete}/3 ready</span></div></div>
    <div className="readiness-summary"><span><small>Monthly exposure</small><strong>{money(unit.monthlyRent,property?.currency)}</strong></span><span><small>Recommended next action</small><strong>{nextAction}</strong></span><button type="button" className="text-button" onClick={assistant}>Draft action <ChevronRight size={14}/></button></div>
    <progress aria-label="Readiness checklist" value={complete} max={3}/>
    <div className="readiness-checks">{(['cleaning','mep','inspection'] as const).map(key=><label className={'check readiness-check '+(checks[key]?'is-complete':'')} key={key}><input
      type="checkbox" checked={checks[key]} onChange={e=>setChecks({...checks,[key]:e.target.checked})}/>{checks[key]&&<CheckCircle2 size={15}/>}<span>{key==='mep'?'MEP':label(key)}</span></label>)}</div>
    <div className="readiness-footer"><small>{blockers.length?`${blockers.length} checklist item${blockers.length===1?'':'s'} still open`:'Unit is ready for leasing activity'}</small><button disabled={complete===3&&checks.cleaning===!!unit.cleaning&&checks.mep===!!unit.mep&&checks.inspection===!!unit.inspection}>Save checklist</button></div>
  </form>;
}

export function Vacancy({ units,properties,work,run,assistant }: {
  units:Unit[];properties:Property[];work:Work[];run:Run;assistant:()=>void;
}) {
  const [market,setMarket]=useState('');
  const [sort,setSort]=useState<'age'|'rent'|'readiness'>('age');
  const [focus,setFocus]=useState<'all'|'blocked'|'aging'|'ready'>('all');
  const [query,setQuery]=useState('');
  const scoped=new Map(properties.filter(p=>!market||p.market===market).map(p=>[p.id,p]));
  const available=units.filter(unit=>unit.occupancy==='VACANT'&&scoped.has(unit.propertyId)&&[unit.label,scoped.get(unit.propertyId)?.name].join(' ').toLowerCase().includes(query.trim().toLowerCase())&&(
    focus==='all'||focus==='blocked'&&(!unit.cleaning||!unit.mep||!unit.inspection)||focus==='aging'&&vacantDays(unit)>=30||focus==='ready'&&unit.cleaning&&unit.mep&&unit.inspection));
  const ordered=[...available].sort((a,b)=>sort==='rent'?(b.monthlyRent??0)-(a.monthlyRent??0):sort==='readiness'?((!b.cleaning?1:0)+(!b.mep?1:0)+(!b.inspection?1:0))-((!a.cleaning?1:0)+(!a.mep?1:0)+(!a.inspection?1:0)):vacantDays(b)-vacantDays(a));
  const rental=work.filter(row=>scoped.has(row.propertyId));
  const enquiries=rental.filter(w=>w.kind==='ENQUIRY');
  const completed=rental.filter(w=>w.kind==='VIEWING'&&w.status==='COMPLETED');
  const watched=rental.filter(w=>w.kind==='OFFER'&&w.status==='ACCEPTED');
  const converted=new Set(completed.map(w=>w.parentId).filter(Boolean)).size;
  const averageDays=available.length?Math.round(available.reduce((sum,unit)=>sum+vacantDays(unit),0)/available.length):0;
  const rentAtRisk=available.reduce((sum,unit)=>sum+(unit.monthlyRent??0),0);
  const blocked=available.filter(unit=>!unit.cleaning||!unit.mep||!unit.inspection).length;
  return <>
    <div className="inline between section-actions"><p className="intro">Prioritize long vacancies and remove readiness blockers.</p>
      <div className="inline"><select aria-label="Vacancy market" value={market} onChange={e=>setMarket(e.target.value)}>
        <option value="">All markets</option><option value="QATAR">Qatar</option><option value="DUBAI">Dubai</option></select>
        <button onClick={assistant}>Draft next actions</button></div></div>
    <section className="vacancy-command panel"><div className="inline between"><div><small>Vacancy Command Center</small><h2>Turn empty units into your next lease</h2><p>Prioritized by vacancy age, rental value, and readiness.</p></div>
      <span className={'portfolio-status '+(blocked?'warning':'healthy')}>{blocked?<TriangleAlert size={16}/>:<ShieldCheck size={16}/>} {blocked?`${blocked} readiness blocker${blocked===1?'':'s'}`:'All vacant units ready'}</span></div>
      <div className="vacancy-command-grid"><div><span>Rent at risk / month</span><strong>{properties.find(p=>p.id===available[0]?.propertyId)?.currency??'QAR'} {rentAtRisk.toLocaleString()}</strong></div><div><span>Average vacancy age</span><strong>{averageDays} days</strong></div><div><span>Ready to market</span><strong>{available.length-blocked}/{available.length}</strong></div><div><span>Pipeline conversion</span><strong>{converted}/{enquiries.length}</strong></div></div>
    </section>
    <div className="tile-grid metrics">
      <article className="panel metric"><small>Vacant units</small><strong>{available.length}</strong></article>
      <article className="panel metric"><small>Enquiries with completed viewing</small><strong>{converted}/{enquiries.length}</strong></article>
      <article className="panel metric"><small>Accepted offers</small><strong>{watched.length}</strong></article>
    </div>
    <div className="vacancy-toolbar panel"><label className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search unit or property…" aria-label="Search vacant units"/></label>
      <label className="vacancy-sort"><SlidersHorizontal size={15}/> Focus<select value={focus} onChange={e=>setFocus(e.target.value as typeof focus)}><option value="all">All vacant units</option><option value="blocked">Readiness blockers</option><option value="aging">30+ days vacant</option><option value="ready">Ready to market</option></select></label>
      <label className="vacancy-sort">Sort by<select value={sort} onChange={e=>setSort(e.target.value as typeof sort)}><option value="age">Longest vacant</option><option value="rent">Highest rent at risk</option><option value="readiness">Most readiness blockers</option></select></label><span className="portfolio-result-count">Showing {ordered.length} vacant units</span></div>
    {ordered.map(unit=><Readiness key={(unit.id??'')+'-'+(unit.version??0)} unit={unit} property={scoped.get(unit.propertyId)} run={run} assistant={assistant}/>)}
    {!available.length&&<p className="empty panel">No vacant units in this market.</p>}
  </>;
}
