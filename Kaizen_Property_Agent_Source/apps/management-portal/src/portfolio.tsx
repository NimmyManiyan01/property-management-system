'use client';

import { useState,type FormEvent } from 'react';
import { Building2, MapPin, Plus } from 'lucide-react';
import { api,label,money,vacantDays,type Market,type Models,type Property,type Run,type Unit,type Work } from './api';

export function Portfolio({properties,units,selected,select,run}: {
  properties:Property[];units:Unit[];selected?:string;select:(id:string)=>void;run:Run;
}) {
  const [adding,setAdding]=useState(false);
  const [addingUnit,setAddingUnit]=useState(false);
  const property=properties.find(p=>p.id===selected);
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
    <div className="tile-grid">
      {properties.map(p=><button className="panel portfolio-tile" key={p.id} aria-pressed={p.id===selected} onClick={()=>{select(p.id??'');setAddingUnit(false);}}>
        <Building2 size={22}/><strong>{p.name}</strong><small>{p.district} · {p.currency}</small>
        <span>{p.totalUnits} units · {p.availableUnits} vacant</span>
      </button>)}
    </div>
    {!properties.length&&<p className="empty panel">No properties assigned.</p>}
  </>;
}

function Readiness({unit,property,run}:{unit:Unit;property?:Property;run:Run}) {
  const [checks,setChecks]=useState({cleaning:!!unit.cleaning,mep:!!unit.mep,inspection:!!unit.inspection});
  const complete=Object.values(checks).filter(Boolean).length;
  return <form className="panel form-panel readiness" onSubmit={event=>{
    event.preventDefault();
    void run(()=>api.readiness(unit.propertyId??'',unit.id??'',{...checks,version:unit.version??0}),'Readiness saved.');
  }}>
    <div className="inline between"><div><h3>{unit.label} · {property?.name}</h3>
      <p>{vacantDays(unit)} days vacant · {money(unit.monthlyRent,property?.currency)} / mo</p></div>
      <span className={'badge '+(complete===3?'green':'gold')}>{complete}/3 ready</span></div>
    <progress aria-label="Readiness checklist" value={complete} max={3}/>
    <div className="inline">{(['cleaning','mep','inspection'] as const).map(key=><label className="check" key={key}><input
      type="checkbox" checked={checks[key]} onChange={e=>setChecks({...checks,[key]:e.target.checked})}/>{key==='mep'?'MEP':label(key)}</label>)}</div>
    <button>Save checklist</button>
  </form>;
}

export function Vacancy({ units,properties,work,run,assistant }: {
  units:Unit[];properties:Property[];work:Work[];run:Run;assistant:()=>void;
}) {
  const [market,setMarket]=useState('');
  const scoped=new Map(properties.filter(p=>!market||p.market===market).map(p=>[p.id,p]));
  const available=units.filter(unit=>unit.occupancy==='VACANT'&&scoped.has(unit.propertyId)).sort((a,b)=>vacantDays(b)-vacantDays(a));
  const rental=work.filter(row=>scoped.has(row.propertyId));
  const enquiries=rental.filter(w=>w.kind==='ENQUIRY');
  const completed=rental.filter(w=>w.kind==='VIEWING'&&w.status==='COMPLETED');
  const watched=rental.filter(w=>w.kind==='OFFER'&&w.status==='ACCEPTED');
  const converted=new Set(completed.map(w=>w.parentId).filter(Boolean)).size;
  return <>
    <div className="inline between section-actions"><p className="intro">Prioritize long vacancies and remove readiness blockers.</p>
      <div className="inline"><select aria-label="Vacancy market" value={market} onChange={e=>setMarket(e.target.value)}>
        <option value="">All markets</option><option value="QATAR">Qatar</option><option value="DUBAI">Dubai</option></select>
        <button onClick={assistant}>Draft next actions</button></div></div>
    <div className="tile-grid metrics">
      <article className="panel metric"><small>Vacant units</small><strong>{available.length}</strong></article>
      <article className="panel metric"><small>Enquiries with completed viewing</small><strong>{converted}/{enquiries.length}</strong></article>
      <article className="panel metric"><small>Accepted offers</small><strong>{watched.length}</strong></article>
    </div>
    {available.map(unit=><Readiness key={(unit.id??'')+'-'+(unit.version??0)} unit={unit} property={scoped.get(unit.propertyId)} run={run}/>)}
    {!available.length&&<p className="empty panel">No vacant units in this market.</p>}
  </>;
}
