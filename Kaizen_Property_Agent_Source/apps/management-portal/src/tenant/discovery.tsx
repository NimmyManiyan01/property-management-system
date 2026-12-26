'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, Heart, MapPin, Sparkles, X } from 'lucide-react';
import { money, tenantApi, type Listing, type Reference, type Run, type ViewingRequest } from './api';

const Map = dynamic(() => import('./map'), { ssr:false, loading:()=> <div className="tn-map" aria-label="Loading map" /> });

export const EXAMPLES = [
  '2BHK near my office with parking and gym under QAR 12,000',
  '3BHK apartment in Lusail or West Bay with pool',
  '1BHK or 2BHK in Dubai Marina with gym',
];

function distance(a: Reference, b: Listing) {
  const rad = (value:number) => value*Math.PI/180;
  const h = Math.sin(rad(b.latitude-a.latitude)/2)**2
    + Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(rad(b.longitude-a.longitude)/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}

function matchReasons(row:Listing, query:string, reference?:Reference) {
  const text=query.toLowerCase();
  const reasons:string[]=[];
  if (/\d{1,2}\s*(?:bhk|beds?|bedrooms?)/.test(text)) reasons.push(`${row.beds} bedroom match`);
  if (text.includes(row.area.toLowerCase())) reasons.push('Location match');
  if (/\b(qar|aed)\b/.test(text)) reasons.push('Currency match');
  if (row.amenities) reasons.push(`${row.amenities.split(',').length} amenities`);
  if (reference) reasons.push(`${distance(reference,row).toFixed(1)} km from ${reference.label}`);
  return reasons.slice(0,3);
}

export function Discovery({listings,references,viewings,run,initialQuery=''}:{
  listings:Listing[]; references:Reference[]; viewings:ViewingRequest[]; run:Run; initialQuery?:string;
}) {
  const [query,setQuery] = useState(initialQuery);
  const [applied,setApplied] = useState(initialQuery);
  const [market,setMarket] = useState('');
  const [sort,setSort] = useState('match');
  const [referenceId,setReferenceId] = useState('');
  const [selected,setSelected] = useState('');
  const [coords,setCoords] = useState<{lat:string;lng:string}>({lat:'',lng:''});
  const [geoStatus,setGeoStatus] = useState('');
  const [viewingListing,setViewingListing] = useState<Listing|null>(null);
  const [viewingDate,setViewingDate] = useState('');
  const [viewingWindow,setViewingWindow] = useState<'MORNING'|'AFTERNOON'|'EVENING'>('AFTERNOON');
  const [viewingNote,setViewingNote] = useState('');
  const activeViewing=(listingId:string)=>viewings.find(item=>item.listingId===listingId&&!['CANCELLED','DECLINED'].includes(item.status));
  const comparisonPoints = useMemo(() => {
    const selected = references.find(ref=>ref.id===referenceId);
    if (selected) return [selected];
    return references.filter(ref=>/school/i.test(applied)&&/school/i.test(ref.label)
      || /office|work/i.test(applied)&&/office|work/i.test(ref.label));
  },[references,referenceId,applied]);
  const rows = useMemo(() => {
    const text = applied.toLowerCase();
    const beds = Array.from(text.matchAll(/(\d{1,2})\s*(?:bhk|beds?\b|bedrooms?\b)/g),m=>Number(m[1]));
    const currency = (text.match(/\b(qar|aed)\b/)?.[1] ?? '').toUpperCase();
    const budgetMatch = text.match(/(?:under|below|max)\s*(?:(?:qar|aed)\s*)?([\d,]+)/);
    const budget = budgetMatch ? Number(budgetMatch[1].replaceAll(',','')) : Infinity;
    const areas = ['west bay','lusail','the pearl','dubai marina','downtown dubai','business bay'].filter(area=>text.includes(area));
    const amenities = ['parking','gym','pool','security'].filter(item=>text.includes(item));
    const results = listings.filter(row =>
      (!market||row.currency===market) && (!currency||row.currency===currency) &&
      (!beds.length||beds.includes(row.beds)) && (budget===Infinity||Boolean(market||currency)&&row.rent<=budget) &&
      (!areas.length||areas.some(area=>row.area.toLowerCase().includes(area))) &&
      amenities.every(item=>row.amenities.toLowerCase().includes(item))
    );
    return results.sort((a,b) => {
      if (comparisonPoints.length && (sort==='closest'||(sort==='match'&&/\bnear\b/.test(text)))) {
        return comparisonPoints.reduce((difference,point)=>difference+distance(point,a)-distance(point,b),0);
      }
      if (sort==='amenities') return b.amenities.split(',').length-a.amenities.split(',').length;
      return a.currency.localeCompare(b.currency)||a.rent-b.rent;
    });
  },[listings,applied,market,sort,comparisonPoints]);

  function submitReference(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const label=String(new FormData(form).get('label'));
    void run(()=>tenantApi.reference({label,latitude:Number(coords.lat),longitude:Number(coords.lng)}),'Private reference saved.')
      .then(ok=>{if(ok){form.reset();setCoords({lat:'',lng:''});setGeoStatus('');}});
  }

  function useLocation() {
    if (!navigator.geolocation) { setGeoStatus('Location is unavailable in this browser.'); return; }
    navigator.geolocation.getCurrentPosition(
      ({coords:point})=>{setCoords({lat:point.latitude.toFixed(6),lng:point.longitude.toFixed(6)});setGeoStatus('Coordinates filled. Save the reference to use it.');},
      ()=>setGeoStatus('Location could not be read. You can enter coordinates manually.'),
      {timeout:8000},
    );
  }

  function submitViewing(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!viewingListing||!viewingDate) return;
    void run(()=>tenantApi.requestViewing({listingId:viewingListing.id,preferredDate:viewingDate,preferredWindow:viewingWindow,note:viewingNote.trim()}),'Viewing request submitted to the property agent.')
      .then(ok=>{if(ok){setViewingListing(null);setViewingDate('');setViewingNote('');setViewingWindow('AFTERNOON');}});
  }

  return <>
    <section className="tn-panel">
      <h2><Sparkles size={17}/> AI Natural-Language &amp; Commute-Aware Discovery</h2>
      <p>Search by bedrooms, location, budget and amenities. Private references are used for straight-line distance estimates.</p>
      <form className="tn-actions tn-search" onSubmit={event=>{event.preventDefault();setApplied(query);}}>
        <input aria-label="Describe what you are looking for" value={query} onChange={e=>setQuery(e.target.value)} placeholder='Try “2BHK with gym under QAR 12,000”' maxLength={240}/>
        <button className="primary">Find Matching Homes</button>
      </form>
      <div className="tn-actions">{EXAMPLES.map(example=><button key={example} type="button" onClick={()=>{setQuery(example);setApplied(example);}}>{example}</button>)}</div>
      {Number.isFinite(Number(applied.match(/(?:under|below|max)\s*([\d,]+)/i)?.[1]))&&!market&&!/\b(QAR|AED)\b/i.test(applied)&&<p role="status">Choose a currency for your budget.</p>}
    </section>

    <section className="tn-panel">
      <h2>My Private Reference Locations ({references.length})</h2>
      <div className="tn-actions">{references.map(reference=><div className="tn-actions" key={reference.id}>
        <button type="button" aria-pressed={referenceId===reference.id} onClick={()=>{setReferenceId(reference.id);setSort('closest');}}>
          <MapPin size={14}/> {reference.label}
        </button>
        <button type="button" aria-label={'Remove '+reference.label} onClick={()=>void run(()=>tenantApi.removeReference(reference.id),'Reference removed.')
          .then(ok=>{if(ok&&referenceId===reference.id)setReferenceId('');})}>×</button>
      </div>)}</div>
      <details><summary>Add Reference Pin</summary>
        <form className="tn-actions" onSubmit={submitReference}>
          <label>Label<input name="label" required maxLength={70}/></label>
          <label>Latitude<input required type="number" step="any" min={-90} max={90} value={coords.lat} onChange={e=>setCoords({...coords,lat:e.target.value})}/></label>
          <label>Longitude<input required type="number" step="any" min={-180} max={180} value={coords.lng} onChange={e=>setCoords({...coords,lng:e.target.value})}/></label>
          <button type="button" onClick={useLocation}>Use Current Location</button><button className="primary">Save reference</button>
        </form>
        {geoStatus&&<p role="status">{geoStatus}</p>}
      </details>
    </section>
    <div className="tn-actions">
      <select aria-label="Filter market currency" value={market} onChange={e=>setMarket(e.target.value)}>
        <option value="">All GCC Markets</option><option value="QAR">Qatar (QAR)</option><option value="AED">UAE (AED)</option>
      </select>
      <select aria-label="Sort results" value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="match">Best Match</option><option value="closest">Closest to Reference</option>
        <option value="rent">Lowest Rent by Currency</option><option value="amenities">Most Amenities</option>
      </select>
      <span>{rows.length} matching homes</span>
    </div>
    <section className="tn-discovery-summary">
      <div><small>Discovery summary</small><strong>{rows.length} homes fit your brief</strong><span>{comparisonPoints.length?`Sorted around ${comparisonPoints[0].label}`:'Add a private reference to compare commute distance'}</span></div>
      <div><small>Decision support</small><strong>{rows.filter(row=>row.saved).length} shortlisted</strong><span>{rows.filter(row=>row.held).length} currently on hold</span></div>
      <div><small>Search state</small><strong>{applied?'Brief applied':'Browse mode'}</strong><span>{market?`${market} currency selected`:'All GCC markets'}</span></div>
    </section>
    {viewings.length>0&&<section className="tn-panel tn-viewing-requests"><div className="tn-spread"><div><small>Appointment tracker</small><h2>Viewing requests</h2><p>Follow up on preferred viewing times without losing the listing context.</p></div><CalendarClock size={22}/></div><div className="tn-viewing-request-list">{viewings.slice(0,4).map(viewing=><article className="tn-viewing-request-card" key={viewing.id}><div><strong>{viewing.listingTitle}</strong><span>{viewing.listingCode} · {viewing.brokerName}</span><small>{new Date(viewing.preferredDate+'T00:00:00').toLocaleDateString()} · {viewing.preferredWindow.toLowerCase()} · {viewing.status.toLowerCase()}</small></div><div className="tn-actions">{viewing.status==='REQUESTED'&&<button onClick={()=>void run(()=>tenantApi.cancelViewing(viewing.id),'Viewing request cancelled.')}>Cancel request</button>}</div></article>)}</div></section>}
    <div className="tn-two tn-explorer">
      <div className="tn-panel tn-results">
        {rows.map(row=><article className={'tn-result '+(selected===row.id?'tn-selected':'')} key={row.id}>
          <div className="tn-spread tn-result-heading">
            <button className="tn-link" onClick={()=>setSelected(row.id)}><strong>{row.title}</strong></button>
            <span className="tn-match-badge">{row.held?'On hold':row.saved?'Shortlisted':'Matched'}</span>
            <button type="button" aria-label={row.saved?'Remove from wishlist':'Save to wishlist'} aria-pressed={row.saved}
              onClick={()=>void run(()=>tenantApi.save(row.id,!row.saved),row.saved?'Removed from wishlist.':'Saved to wishlist.')}><Heart size={15} fill={row.saved?'currentColor':'none'}/></button>
          </div>
          <p>{row.area} · {row.code} · {row.beds} bedrooms</p>
          <p className="tn-result-amenities">{row.amenities}</p>
          <div className="tn-match-reasons">{matchReasons(row,applied,comparisonPoints[0]).map(reason=><span key={reason}>{reason}</span>)}</div>
          <p>{row.brokerName}{comparisonPoints.map(point=>' · '+point.label+' '+distance(point,row).toFixed(1)+' km straight-line').join('')}</p>
          <div className="tn-spread"><strong>{money(row.currency,row.rent,0)}/mo</strong>
            <div className="tn-actions"><button disabled={row.held} onClick={()=>void run(()=>tenantApi.reserve(row.id),'48-hour reservation created.')}>{row.held?'On hold':'Reserve unit'}</button><button disabled={Boolean(activeViewing(row.id))} onClick={()=>setViewingListing(row)}>{activeViewing(row.id)?'Viewing requested':'Request viewing'}</button></div></div>
        </article>)}
        {!rows.length&&<p>No homes match these filters. Try removing an amenity or widening the search.</p>}
      </div>
      <Map rows={rows} selected={selected} choose={setSelected}/>
    </div>
    {viewingListing&&<div className="tn-viewing-modal-backdrop" role="presentation" onClick={event=>{if(event.target===event.currentTarget)setViewingListing(null);}}><section className="tn-viewing-modal" role="dialog" aria-modal="true" aria-labelledby="tenant-viewing-title"><div className="tn-spread"><div><small>Schedule next step</small><h2 id="tenant-viewing-title">Request a viewing</h2></div><button type="button" aria-label="Close viewing request" onClick={()=>setViewingListing(null)}><X size={17}/></button></div><p className="tn-viewing-modal-listing"><strong>{viewingListing.title}</strong><span>{viewingListing.area} · {viewingListing.code} · {viewingListing.brokerName}</span></p><form className="tn-viewing-form" onSubmit={submitViewing}><label>Preferred date<input type="date" min={new Date().toISOString().slice(0,10)} value={viewingDate} onChange={event=>setViewingDate(event.target.value)} required/></label><label>Preferred time window<select value={viewingWindow} onChange={event=>setViewingWindow(event.target.value as typeof viewingWindow)}><option value="MORNING">Morning · 9:00–12:00</option><option value="AFTERNOON">Afternoon · 12:00–16:00</option><option value="EVENING">Evening · 16:00–19:00</option></select></label><label>Message for the agent (optional)<textarea rows={3} maxLength={600} value={viewingNote} onChange={event=>setViewingNote(event.target.value)} placeholder="Mention any access needs or questions."/></label><div className="tn-viewing-form-footer"><span>Your request is sent to the listing agent for confirmation.</span><button className="primary" disabled={!viewingDate}>Submit request</button></div></form></section></div>}
  </>;
}
