'use client';

import { useState,type FormEvent } from 'react';
import { BadgeCheck, Building2, Search } from 'lucide-react';
import { api,label,type Market,type Models,type Run } from './api';

export function Directory({brokers,me,run}:{brokers:Models['Broker'][];me:Models['Me'];run:Run}) {
  const [query,setQuery]=useState('');
  const [market,setMarket]=useState('');
  const [licence,setLicence]=useState(false);
  const matches=brokers.filter(b=>(!market||b.market===market)&&[b.displayName,b.agency,b.region,b.licenceNo,b.brokerage].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    if(await run(()=>api.submitLicence(String(data.get('market')) as Market,{
      licenceNo:String(data.get('licence')),expiresOn:String(data.get('expiry')),
    }),'Licence sent for review.')) setLicence(false);
  };
  return <>
    <div className="panel form-panel">
      <div className="inline between"><div><h2>My market licences</h2><p>{me.broker?.displayName} · {me.broker?.agency}</p></div>
        <button onClick={()=>setLicence(!licence)}>Submit or replace a licence</button></div>
      {me.licences?.map(item=><div className="inline between unit-line" key={item.market}>
        <strong>{label(item.market)} · {item.licenceNo}</strong>
        <span>Expires {item.expiresOn}</span>
        <span className={'badge '+(item.verified&&Date.parse(item.expiresOn??'')+86400000>Date.now()?'green':'gold')}>
          {item.verified?(Date.parse(item.expiresOn??'')+86400000>Date.now()?'Verified':'Expired'):'Pending review'}
        </span>
      </div>)}
      {licence&&<form onSubmit={submit}>
        <div className="fields">
          <label>Market<select name="market"><option value="QATAR">Qatar</option><option value="DUBAI">Dubai</option></select></label>
          <label>Licence number<input name="licence" required maxLength={60}/></label>
          <label>Expiry date<input name="expiry" required type="date"/></label>
        </div><button className="primary">Submit for verification</button>
      </form>}
    </div>
    <div className="panel workflow-toolbar">
      <label className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find an agent, agency, region or licence…" aria-label="Search brokers"/></label>
      <select value={market} onChange={e=>setMarket(e.target.value)} aria-label="Broker market">
        <option value="">All markets</option><option value="QATAR">Qatar</option><option value="DUBAI">Dubai</option>
      </select>
    </div>
    <div className="tile-grid">{matches.map(broker=><article className="panel broker-card" key={broker.username}>
      <div className="inline"><div className="asset-icon"><Building2 size={20}/></div><div><h3>{broker.displayName}</h3><p>{broker.agency}</p></div></div>
      <p>{broker.region} · {broker.brokerage}</p>
      <p className="inline"><BadgeCheck size={17}/> {broker.licenceNo} · Checked {broker.licenceChecked}</p>
      <dl><div><dt>Completed properties</dt><dd>{broker.completedCount}</dd></div>
        <div><dt>Owner rating</dt><dd>{broker.ownerRating==null?'—':broker.ownerRating+'/5'}</dd></div>
        <div><dt>Tenant rating</dt><dd>{broker.tenantRating==null?'—':broker.tenantRating+'/5'}</dd></div></dl>
    </article>)}</div>
    {!matches.length&&<p className="panel empty">No verified demo brokers match the filters.</p>}
  </>;
}
