'use client';

import { useMemo,useState } from 'react';
import dynamic from 'next/dynamic';
import { Building2, ChevronLeft, ChevronRight, Heart, Layers3, MapPin, Search, X } from 'lucide-react';
import { api,label,money,type Property,type Unit,type Run } from './api';
import type { Bounds,Focus } from './property-map';

const PropertyMap = dynamic(() => import('./property-map'), { ssr: false, loading: () => <p className="map-warning">Loading map…</p> });

export default function Explorer({ properties,units,run,openProperty }: {
  properties: Property[]; units: Unit[]; run: Run; openProperty: (id: string) => void;
}) {
  const [query,setQuery]=useState('');
  const [focus,setFocus]=useState<Focus>('GCC');
  const [market,setMarket]=useState('ALL');
  const [type,setType]=useState('ALL');
  const [purpose,setPurpose]=useState('ALL');
  const [beds,setBeds]=useState('ALL');
  const [saved,setSaved]=useState(false);
  const [inView,setInView]=useState(false);
  const [clustered,setClustered]=useState(true);
  const [active,setActive]=useState<string>();
  const [reset,setReset]=useState(0);
  const [bounds,setBounds]=useState<Bounds>();
  const byProperty=useMemo(() => {
    const grouped=new Map<string,Unit[]>();
    for (const unit of units) {
      if (!unit.propertyId) continue;
      const items=grouped.get(unit.propertyId) ?? [];
      items.push(unit);
      grouped.set(unit.propertyId,items);
    }
    return grouped;
  },[units]);
  const filtered=useMemo(() => properties.filter(property => {
    const propertyUnits=byProperty.get(property.id ?? '') ?? [];
    const words=[property.name,property.district,property.code,property.address,...propertyUnits.map(unit=>unit.label)].join(' ').toLowerCase();
    return words.includes(query.trim().toLowerCase())
      && (market==='ALL'||property.market===market)
      && (type==='ALL'||property.type===type)
      && (purpose==='ALL'||property.purpose===purpose)
      && (beds==='ALL'||propertyUnits.some(unit=>beds==='4+' ? (unit.beds ?? -1)>=4 : unit.beds===Number(beds)))
      && (!saved||property.saved);
  }),[properties,byProperty,query,market,type,purpose,beds,saved]);
  const cards=filtered.filter(property => !inView||!bounds||(property.latitude!=null&&property.longitude!=null
    && property.latitude>=bounds.south&&property.latitude<=bounds.north
    && property.longitude>=bounds.west&&property.longitude<=bounds.east));
  const index=cards.findIndex(property=>property.id===active);
  const selected=index<0 ? undefined : cards[index];
  const focusMap=(next:Focus) => { setFocus(next); setMarket(next==='GCC'?'ALL':next); setActive(undefined); setReset(reset+1); };
  const move=(direction:number) => {
    if (cards.length) setActive(cards[(index+direction+cards.length)%cards.length]?.id);
  };

  return <>
    <div className="explorer-toolbar panel">
      <div className="pill-group">
        <button className={!saved?'selected-pill':''} onClick={()=>setSaved(false)}>Overview</button>
        <button className={saved?'selected-pill':''} onClick={()=>setSaved(true)}>Saved properties</button>
      </div>
      <div className="pill-group">
        <button className={clustered?'selected-pill':''} onClick={()=>setClustered(true)}><Layers3 size={16}/> Clusters</button>
        <button className={!clustered?'selected-pill':''} onClick={()=>setClustered(false)}><MapPin size={16}/> Individual pins</button>
      </div>
    </div>
    <div className="explorer-grid">
      <section className="panel explorer-results" aria-label="Assigned property results">
        <div className="explorer-filters">
          <strong>Properties ({cards.length} of {properties.length})</strong>
          <label className="search"><Search size={16}/><input aria-label="Search properties" placeholder="Search West Bay, DIFC, property or unit…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <div className="filter-grid">
            <label>Market<select value={market} onChange={e=>setMarket(e.target.value)}><option value="ALL">All markets</option><option value="QATAR">Qatar</option><option value="DUBAI">Dubai</option></select></label>
            <label>Portfolio<select value={type} onChange={e=>setType(e.target.value)}>{['ALL','RESIDENTIAL','COMMERCIAL','MIXED'].map(v=><option key={v}>{v}</option>)}</select></label>
            <label>Purpose<select value={purpose} onChange={e=>setPurpose(e.target.value)}>{['ALL','RENT','SALE','UPCOMING'].map(v=><option key={v}>{v}</option>)}</select></label>
            <label>Bedrooms<select value={beds} onChange={e=>setBeds(e.target.value)}>{['ALL','0','1','2','3','4+'].map(v=><option key={v} value={v}>{v==='0'?'Studio':v}</option>)}</select></label>
          </div>
          <label className="check"><input type="checkbox" checked={inView} onChange={e=>setInView(e.target.checked)}/> Search in map area</label>
        </div>
        <div className="property-list">
          {cards.map(property=>{
            const id=property.id ?? '';
            const occupancy=property.totalUnits ? Math.round((property.occupiedUnits ?? 0)/property.totalUnits*100) : 0;
            return <article key={id} className={'property-card '+(active===id?'is-active':'')}>
              <div className="asset-icon"><Building2 size={24}/></div>
              <div className="card-content">
                <small>{property.code?.length && property.code.length>26 ? property.code.slice(0,14) : property.code} · {label(property.type)}</small>
                <button className="text-button property-name" onClick={()=>setActive(id)}>{property.name}</button>
                <p>{property.district} · {label(property.market)}</p>
                <strong>{property.purpose==='RENT' ? 'From '+money(property.startingRent,property.currency)+' / mo' : label(property.purpose)}</strong>
                <p>{property.occupiedUnits}/{property.totalUnits} occupied · {property.availableUnits} vacant</p>
                <progress aria-label="Occupancy" value={occupancy} max={100}/>
                <button className="text-button" onClick={()=>openProperty(id)}>Details</button>
              </div>
              <button className="icon-button save" aria-label={property.saved?'Remove saved property':'Save property'} aria-pressed={!!property.saved}
                onClick={()=>run(()=>api.save(id,!property.saved),property.saved?'Property removed.':'Property saved.')}><Heart size={17} fill={property.saved?'currentColor':'none'}/></button>
            </article>;
          })}
          {!cards.length&&<p className="empty">No assigned properties match these filters.</p>}
        </div>
      </section>
      <section className="panel map-panel" aria-label="Property map and details">
        <PropertyMap properties={filtered} active={selected?.id} clustered={clustered} focus={focus} reset={reset} select={setActive} reportBounds={setBounds}/>
        <div className="map-actions">
          {([['GCC','GCC overview'],['QATAR','Doha / Lusail'],['DUBAI','Dubai']] as const).map(([value,text])=>
            <button key={value} aria-pressed={focus===value} onClick={()=>focusMap(value)}>{text}</button>)}
        </div>
        {selected&&<article className="map-detail">
          <div className="inline between"><small>{selected.code} · {selected.currency} · {index+1}/{cards.length}</small>
            <div className="inline compact"><button className="icon-button" aria-label="Previous property" onClick={()=>move(-1)}><ChevronLeft size={16}/></button>
              <button className="icon-button" aria-label="Next property" onClick={()=>move(1)}><ChevronRight size={16}/></button>
              <button className="icon-button" aria-label="Close property card" onClick={()=>setActive(undefined)}><X size={16}/></button></div></div>
          <h3>{selected.name}</h3><p><MapPin size={14}/> {selected.address}</p>
          <div className="inline between map-stats"><span>{selected.totalUnits} units</span><span>{selected.occupiedUnits} occupied</span><span>{selected.availableUnits} vacant</span></div>
          <button className="primary" onClick={()=>openProperty(selected.id ?? '')}>View full property details</button>
        </article>}
      </section>
    </div>
  </>;
}
