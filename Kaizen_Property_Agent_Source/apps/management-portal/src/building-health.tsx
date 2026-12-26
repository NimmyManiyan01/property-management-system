'use client';

import { useMemo,useState } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ClipboardCheck, Clock3, ShieldCheck, Wrench, type LucideIcon } from 'lucide-react';
import { label,vacantDays,type Kind,type Property,type Unit,type Work } from './api';

type HealthTarget = 'properties'|'vacancy'|'maintenance'|'leasing'|'documents';
type HealthTone = 'green'|'gold'|'red';

type UnitHealth = {
  unit: Unit;
  property?: Property;
  direct: Work[];
  propertyRecords: Work[];
  blockers: string[];
  overdue: Work[];
  openMaintenance: Work[];
  nextDue?: Work;
  score: number;
  tone: HealthTone;
  status: string;
  action: string;
};

const terminalStatuses = new Set(['COMPLETED','CLOSED','CANCELLED','WITHDRAWN','LOST','DECLINED']);
const active = (row: Work) => !terminalStatuses.has(row.status ?? '');
const dueTime = (row: Work) => row.dueOn ? Date.parse(`${row.dueOn}T23:59:59`) : Number.POSITIVE_INFINITY;
const overdue = (row: Work) => Boolean(row.dueOn && dueTime(row) < Date.now() && active(row));

function healthTone(score: number): HealthTone {
  return score >= 85 ? 'green' : score >= 65 ? 'gold' : 'red';
}

function healthStatus(tone: HealthTone) {
  return tone === 'green' ? 'Healthy' : tone === 'gold' ? 'Watch' : 'Action required';
}

function scoreHealth(occupied: number, total: number, readyVacant: number, vacant: number, openMaintenance: number, dueRecords: number, overdueRecords: number) {
  const occupancy = total ? occupied / total * 100 : 100;
  const readiness = vacant ? readyVacant / vacant * 100 : 100;
  const maintenance = total ? Math.max(0,100-(openMaintenance / total * 100)) : 100;
  const controls = dueRecords ? Math.max(0,100-(overdueRecords / dueRecords * 100)) : 100;
  return {
    score:Math.round(occupancy*.3+readiness*.25+maintenance*.25+controls*.2),
    occupancy:Math.round(occupancy),
    readiness:Math.round(readiness),
    maintenance:Math.round(maintenance),
    controls:Math.round(controls),
  };
}

export function BuildingHealth({properties,units,work,open}: {
  properties:Property[]; units:Unit[]; work:Work[]; open:(target:HealthTarget,tab?:Kind)=>void;
}) {
  const [query,setQuery]=useState('');
  const [focus,setFocus]=useState<'ALL'|'ATTENTION'|'VACANT'|'OCCUPIED'>('ALL');
  const [expanded,setExpanded]=useState<string>();
  const propertyById=new Map(properties.map(property=>[property.id,property]));
  const unitHealth=useMemo<UnitHealth[]>(()=>units.map(unit=>{
    const property=propertyById.get(unit.propertyId);
    const direct=work.filter(row=>row.unitId===unit.id);
    const propertyRecords=work.filter(row=>row.propertyId===unit.propertyId&&!row.unitId);
    const blockers=unit.occupancy==='VACANT' ? [!unit.cleaning?'Cleaning':null,!unit.mep?'MEP':null,!unit.inspection?'Inspection':null].filter(Boolean) as string[] : [];
    const overdueRows=direct.filter(overdue);
    const openMaintenance=direct.filter(row=>row.kind==='WORK_ORDER'&&active(row));
    const nextDue=[...direct].filter(row=>row.dueOn&&active(row)).sort((a,b)=>dueTime(a)-dueTime(b))[0];
    const ready=3-blockers.length;
    const score=Math.max(0,Math.round((unit.occupancy==='OCCUPIED'?100:40)+(ready/3*35)-(openMaintenance.length*12)-(overdueRows.length*25)));
    const tone=healthTone(score);
    const status=overdueRows.length||blockers.length>=2?'Action required':blockers.length||openMaintenance.length?'Watch':'Healthy';
    const action=overdueRows.length?'Resolve an overdue unit record':blockers.length?`Complete ${blockers[0]} readiness`:openMaintenance.length?'Review maintenance coordination':unit.occupancy==='VACANT'?'Prioritize leasing activity':'Continue monitoring';
    return {unit,property,direct,propertyRecords,blockers,overdue:overdueRows,openMaintenance,nextDue,score,tone,status,action};
  }),[units,work,properties]);
  const summary=useMemo(()=>{
    const occupied=units.filter(unit=>unit.occupancy==='OCCUPIED').length;
    const vacant=units.filter(unit=>unit.occupancy==='VACANT').length;
    const readyVacant=units.filter(unit=>unit.occupancy==='VACANT'&&unit.cleaning&&unit.mep&&unit.inspection).length;
    const maintenanceOpen=work.filter(row=>row.kind==='WORK_ORDER'&&active(row));
    const dueRecords=work.filter(row=>row.dueOn&&active(row));
    const overdueRecords=dueRecords.filter(overdue);
    const score=scoreHealth(occupied,units.length,readyVacant,vacant,maintenanceOpen.length,dueRecords.length,overdueRecords.length);
    return {occupied,vacant,readyVacant,maintenanceOpen,maintenanceTotal:work.filter(row=>row.kind==='WORK_ORDER').length,dueRecords,overdueRecords,score,documents:work.filter(row=>row.kind==='DOCUMENT').length,statements:work.filter(row=>row.kind==='FINANCE').length,assets:work.filter(row=>row.kind==='BUILDING_ASSET').length,leasing:work.filter(row=>['LISTING','ENQUIRY','VIEWING','OFFER','ONBOARDING','LEASE'].includes(row.kind??'')).length,totalRecords:work.length};
  },[units,work]);
  const propertiesHealth=useMemo(()=>properties.map(property=>{
    const propertyUnits=units.filter(unit=>unit.propertyId===property.id);
    const propertyWork=work.filter(row=>row.propertyId===property.id);
    const occupied=propertyUnits.filter(unit=>unit.occupancy==='OCCUPIED').length;
    const vacant=propertyUnits.filter(unit=>unit.occupancy==='VACANT').length;
    const ready=propertyUnits.filter(unit=>unit.occupancy==='VACANT'&&unit.cleaning&&unit.mep&&unit.inspection).length;
    const openMaintenance=propertyWork.filter(row=>row.kind==='WORK_ORDER'&&active(row)).length;
    const dueRecords=propertyWork.filter(row=>row.dueOn&&active(row));
    const score=scoreHealth(occupied,propertyUnits.length,ready,vacant,openMaintenance,dueRecords.length,dueRecords.filter(overdue).length);
    return {property,units:propertyUnits,occupied,vacant,ready,openMaintenance,overdue:dueRecords.filter(overdue).length,score};
  }),[properties,units,work]);
  const visibleUnits=unitHealth.filter(row=>{
    const matches=[row.unit.label,row.property?.name,row.status,row.action].join(' ').toLowerCase().includes(query.trim().toLowerCase());
    const focused=focus==='ALL'||focus==='ATTENTION'&&row.tone!=='green'||focus==='VACANT'&&row.unit.occupancy==='VACANT'||focus==='OCCUPIED'&&row.unit.occupancy==='OCCUPIED';
    return matches&&focused;
  });
  const attentionUnits=unitHealth.filter(row=>row.tone!=='green');
  const scoreTone=healthTone(summary.score.score);
  const composition:{title:string;value:number;detail:string;Icon:LucideIcon}[]=[
    {title:'Occupancy',value:summary.score.occupancy,detail:'Occupied units / total units',Icon:Building2},
    {title:'Vacancy readiness',value:summary.score.readiness,detail:`${summary.readyVacant} of ${summary.vacant} vacant units ready`,Icon:CheckCircle2},
    {title:'Maintenance',value:summary.score.maintenance,detail:`${summary.maintenanceOpen.length} open work order${summary.maintenanceOpen.length===1?'':'s'}`,Icon:Wrench},
    {title:'Operational controls',value:summary.score.controls,detail:`${summary.overdueRecords.length} overdue due-date record${summary.overdueRecords.length===1?'':'s'}`,Icon:ClipboardCheck},
  ];

  return <>
    <div className="inline between section-actions"><p className="intro">Consolidated health across every assigned property, unit and operational sub-module.</p>
      <div className="inline"><button onClick={()=>open('properties')}><Building2 size={15}/> Portfolio details</button><button className="primary" onClick={()=>open('maintenance')}><Wrench size={15}/> Review maintenance</button></div>
    </div>
    <section className="panel building-health-hero">
      <div className="building-health-hero-heading"><div><div className="eyebrow"><Activity size={15}/> Portfolio operating intelligence</div><h2>Building Health overview</h2><p>This score combines the activity of {units.length} unit{units.length===1?'':'s'} across {properties.length} propert{properties.length===1?'y':'ies'}: occupancy, vacancy readiness, maintenance, leasing controls and due-date performance.</p></div>
        <div className="building-health-score-wrap"><div className={'building-health-score '+scoreTone}><strong>{summary.score.score}</strong><span>/100</span></div><div><span className={'badge '+scoreTone}>{healthStatus(scoreTone)}</span><small>Portfolio health score</small></div></div></div>
      <div className="building-health-summary"><div><span>Properties</span><strong>{properties.length}</strong><small>Assigned portfolio</small></div><div><span>Total units</span><strong>{units.length}</strong><small>Unit-level coverage</small></div><div><span>Occupied</span><strong>{summary.occupied}</strong><small>{summary.score.occupancy}% occupancy</small></div><div><span>Vacant</span><strong>{summary.vacant}</strong><small>{summary.readyVacant} ready to market</small></div><div><span>Attention</span><strong className={attentionUnits.length?'attention':''}>{attentionUnits.length}</strong><small>{summary.overdueRecords.length} overdue records</small></div></div>
    </section>
    <section className="panel building-health-composition"><div className="inline between"><div><h2>Health composition</h2><p>Each component contributes to the overall score.</p></div><span className="badge">Live from workspace data</span></div>
      <div className="building-health-components">{composition.map(({title,value,detail,Icon})=><div className="building-health-component" key={title}><div className="inline between"><span><Icon size={15}/> {title}</span><strong>{value}%</strong></div><div className="building-health-bar"><i className={healthTone(value)} style={{width:`${value}%`}}/></div><small>{detail}</small></div>)}</div>
      <div className="building-health-module-strip" aria-label="Module coverage contributing to building health"><div><span><Clock3 size={14}/> Leasing</span><strong>{summary.leasing}</strong><small>linked records</small></div><div><span><Wrench size={14}/> Maintenance</span><strong>{summary.maintenanceTotal}</strong><small>{summary.maintenanceOpen.length} open</small></div><div><span><ClipboardCheck size={14}/> Documents</span><strong>{summary.documents}</strong><small>controlled references</small></div><div><span><CalendarDays size={14}/> Statements</span><strong>{summary.statements}</strong><small>finance records</small></div><div><span><Building2 size={14}/> Building assets</span><strong>{summary.assets}</strong><small>service records</small></div><div><span><Activity size={14}/> Total activity</span><strong>{summary.totalRecords}</strong><small>all linked records</small></div></div>
    </section>
    <div className="building-health-columns">
      <section className="panel building-health-properties"><div className="inline between"><div><h2>Property health roll-up</h2><p>Every building rolls up its unit and work activity.</p></div><button className="text-button" onClick={()=>open('properties')}>Open properties <ArrowUpRight size={14}/></button></div>
        <div className="building-health-property-list">{propertiesHealth.map(item=>{const tone=healthTone(item.score.score);return <article key={item.property.id} className="building-health-property"><div className="inline between"><div><h3>{item.property.name}</h3><p>{item.property.district} · {item.property.market}</p></div><span className={'badge '+tone}>{item.score.score}/100</span></div><div className="building-health-property-facts"><span><small>Units</small><strong>{item.units.length}</strong></span><span><small>Occupied</small><strong>{item.occupied}</strong></span><span><small>Vacant</small><strong>{item.vacant}</strong></span><span><small>Open maintenance</small><strong>{item.openMaintenance}</strong></span></div><div className="building-health-bar"><i className={tone} style={{width:`${item.score.score}%`}}/></div><small className="building-health-property-note">{item.overdue?`${item.overdue} overdue record${item.overdue===1?'':'s'} need follow-up`:`${item.ready} vacant unit${item.ready===1?'':'s'} ready for leasing`}</small></article>;})}</div>
      </section>
      <section className="panel building-health-action-queue"><div className="inline between"><div><h2>Unit action queue</h2><p>Prioritized from unit-level events.</p></div><span className={'badge '+(attentionUnits.length?'gold':'green')}>{attentionUnits.length} requiring attention</span></div>{attentionUnits.length?<div className="building-health-queue-list">{attentionUnits.slice(0,5).map(item=><button key={item.unit.id} onClick={()=>{setFocus('ATTENTION');setQuery(item.unit.label??'');}}><span className="building-health-queue-icon"><AlertTriangle size={15}/></span><span><strong>{item.unit.label} · {item.property?.name}</strong><small>{item.action}</small></span><ArrowUpRight size={14}/></button>)}</div>:<div className="building-health-clear"><CheckCircle2 size={20}/><strong>All units are on track</strong><span>No unit-level blockers or overdue activity.</span></div>}<div className="building-health-quick-actions"><button onClick={()=>open('vacancy')}><Clock3 size={14}/> Vacancy readiness</button><button onClick={()=>open('documents')}><ClipboardCheck size={14}/> Documents &amp; statements</button></div></section>
    </div>
    <section className="panel building-health-units"><div className="inline between"><div><h2>Unit-level health register</h2><p>Expand a unit to review its readiness, maintenance and linked records.</p></div><span className="building-health-result-count">Showing {visibleUnits.length} of {unitHealth.length}</span></div>
      <div className="building-health-toolbar"><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search unit or property..." aria-label="Search units"/><select value={focus} onChange={event=>setFocus(event.target.value as typeof focus)} aria-label="Filter unit health"><option value="ALL">All units</option><option value="ATTENTION">Needs attention</option><option value="VACANT">Vacant units</option><option value="OCCUPIED">Occupied units</option></select></div>
      {visibleUnits.length?<div className="building-health-unit-list">{visibleUnits.map(item=>{const id=item.unit.id??item.unit.label??'';const openRow=expanded===id;return <article className="building-health-unit" key={id}><button className="building-health-unit-head" onClick={()=>setExpanded(openRow?undefined:id)} aria-expanded={openRow}><span className="building-health-unit-title"><strong>{item.unit.label}</strong><small>{item.property?.name??'Unassigned property'} · {label(item.unit.occupancy)}</small></span><span className="building-health-unit-facts"><span>{item.unit.occupancy==='VACANT'?`${3-item.blockers.length}/3 ready`:'Occupied'}</span><span>{item.openMaintenance.length} maintenance</span><span className={'badge '+item.tone}>{item.status}</span><ArrowUpRight size={15}/></span></button>{openRow&&<div className="building-health-unit-detail"><div className="building-health-detail-grid"><span><small>Recommended action</small><strong>{item.action}</strong></span><span><small>Vacancy age</small><strong>{item.unit.occupancy==='VACANT'?`${vacantDays(item.unit)} days`:'Not vacant'}</strong></span><span><small>Linked unit records</small><strong>{item.direct.length}</strong></span><span><small>Property-level controls</small><strong>{item.propertyRecords.length}</strong></span></div>{item.blockers.length>0&&<div className="building-health-detail-alert"><AlertTriangle size={15}/><span>Readiness blockers: {item.blockers.join(', ')}</span></div>}{item.direct.length?<div className="building-health-linked-records">{item.direct.slice(0,5).map(row=><div key={row.id}><span><CalendarDays size={13}/> {row.dueOn?`Due ${row.dueOn}`:'No due date'}</span><strong>{row.title}</strong><small>{label(row.kind)} · {label(row.status)}</small></div>)}</div>:<p className="building-health-no-records">No unit-specific records are currently linked. Property-level controls remain visible in the property roll-up.</p>}</div>}</article>;})}</div>:<p className="empty">No units match this health filter.</p>}
    </section>
  </>;
}
