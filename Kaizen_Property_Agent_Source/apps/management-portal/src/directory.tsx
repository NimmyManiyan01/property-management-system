'use client';

import { useState,type FormEvent } from 'react';
import { BadgeCheck, Building2, Search, X } from 'lucide-react';
import { api,label,type Market,type Models,type Run } from './api';
import { localizedText } from './shared/arabic';

export function Directory({brokers,me,run,arabic=false}:{brokers:Models['Broker'][];me:Models['Me'];run:Run;arabic?:boolean}) {
  const [query,setQuery]=useState('');
  const [market,setMarket]=useState('');
  const [licence,setLicence]=useState(false);
  const [selectedBroker,setSelectedBroker]=useState<Models['Broker']>();
  const matches=brokers.filter(b=>(!market||b.market===market)&&[b.displayName,b.agency,b.region,b.licenceNo,b.brokerage].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const t=(english:string,arabicText:string)=>arabic?arabicText:english;
  const marketName=(value:string|undefined)=>value==='QATAR'?t('Qatar','قطر'):value==='DUBAI'?t('Dubai','دبي'):value??'';
  const dataText=(value:string|undefined)=>localizedText(value,arabic);
  const hasCurrentLicence=Boolean(me.licences?.some(item=>item.verified&&item.expiresOn&&Date.parse(item.expiresOn)>=Date.now()));
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    if(await run(()=>api.submitLicence(String(data.get('market')) as Market,{
      licenceNo:String(data.get('licence')),expiresOn:String(data.get('expiry')),
    }),'Licence sent for review.')) setLicence(false);
  };
  return <>
    <div className="panel form-panel">
      <div className="inline between"><div><h2>{t('My market licences','تراخيص أسواقي')}</h2><p>{dataText(me.broker?.displayName)} · {dataText(me.broker?.agency)}</p></div>
        {!hasCurrentLicence&&<button onClick={()=>setLicence(!licence)}>{t('Submit or replace a licence','إرسال أو استبدال ترخيص')}</button>}</div>
      {me.licences?.map(item=><div className="inline between unit-line" key={item.market}>
        <strong>{marketName(item.market)} · {item.licenceNo}</strong>
        <span>{t('Expires','ينتهي في')} {item.expiresOn}</span>
        <span className={'badge '+(item.verified&&Date.parse(item.expiresOn??'')+86400000>Date.now()?'green':'gold')}>
          {item.verified?(Date.parse(item.expiresOn??'')+86400000>Date.now()?t('Verified','تم التحقق'):t('Expired','منتهي')):t('Pending review','قيد المراجعة')}
        </span>
      </div>)}
      {licence&&<form onSubmit={submit}>
        <div className="fields">
          <label>{t('Market','السوق')}<select name="market"><option value="QATAR">{marketName('QATAR')}</option><option value="DUBAI">{marketName('DUBAI')}</option></select></label>
          <label>{t('Licence number','رقم الترخيص')}<input name="licence" required maxLength={60}/></label>
          <label>{t('Expiry date','تاريخ الانتهاء')}<input name="expiry" required type="date"/></label>
        </div><button className="primary">{t('Submit for verification','إرسال للتحقق')}</button>
      </form>}
    </div>
    <div className="panel workflow-toolbar">
      <label className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Find an agent, agency, region or licence…','ابحث عن وكيل أو وكالة أو منطقة أو ترخيص…')} aria-label={t('Search brokers','البحث عن الوسطاء')}/></label>
      <select value={market} onChange={e=>setMarket(e.target.value)} aria-label={t('Broker market','سوق الوسيط')}>
        <option value="">{t('All markets','جميع الأسواق')}</option><option value="QATAR">{marketName('QATAR')}</option><option value="DUBAI">{marketName('DUBAI')}</option>
      </select>
    </div>
    <div className="tile-grid">{matches.map(broker=><article className="panel broker-card" key={broker.username}>
      <div className="inline"><div className="asset-icon"><Building2 size={20}/></div><div><h3>{dataText(broker.displayName)}</h3><p>{dataText(broker.agency)}</p></div></div>
      <p>{dataText(broker.region)} · {dataText(broker.brokerage)}</p>
      <p className="inline"><BadgeCheck size={17}/> {broker.licenceNo} · {t('Checked','تم التحقق')} {broker.licenceChecked}</p>
      <dl><div><dt>{t('Completed properties','العقارات المكتملة')}</dt><dd>{broker.completedCount}</dd></div>
        <div><dt>{t('Owner rating','تقييم المالك')}</dt><dd>{broker.ownerRating==null?'—':broker.ownerRating+'/5'}</dd></div>
        <div><dt>{t('Tenant rating','تقييم المستأجر')}</dt><dd>{broker.tenantRating==null?'—':broker.tenantRating+'/5'}</dd></div></dl>
      <div className="broker-actions"><button onClick={()=>setSelectedBroker(broker)}>{t('View profile','عرض الملف')}</button><button onClick={()=>document.getElementById('owner-mandates')?.scrollIntoView({behavior:'smooth',block:'start'})}>{t('Related mandates','التفويضات المرتبطة')}</button></div>
    </article>)}</div>
    {!matches.length&&<p className="panel empty">{t('No verified demo brokers match the filters.','لا يوجد وسطاء تجريبيون موثقون يطابقون عوامل التصفية.')}</p>}
    {selectedBroker&&<div className="broker-modal-backdrop" role="presentation" onClick={event=>{if(event.target===event.currentTarget)setSelectedBroker(undefined);}}>
      <section className="broker-modal" role="dialog" aria-modal="true" aria-labelledby="broker-profile-title">
        <div className="inline between"><div><small>{t('Verified broker profile','ملف وسيط موثق')}</small><h2 id="broker-profile-title">{dataText(selectedBroker.displayName)}</h2></div><button className="icon-button" aria-label={t('Close profile','إغلاق الملف')} onClick={()=>setSelectedBroker(undefined)}><X size={18}/></button></div>
        <p>{dataText(selectedBroker.agency)} · {dataText(selectedBroker.brokerage)}</p>
        <div className="broker-profile-grid"><span><small>{t('Market','السوق')}</small><strong>{marketName(selectedBroker.market)}</strong></span><span><small>{t('Region','المنطقة')}</small><strong>{dataText(selectedBroker.region)}</strong></span><span><small>{t('Licence','الترخيص')}</small><strong>{selectedBroker.licenceNo}</strong></span><span><small>{t('Licence expires','انتهاء الترخيص')}</small><strong>{selectedBroker.licenceExpires}</strong></span></div>
        <div className="broker-profile-rating"><span><small>{t('Completed properties','العقارات المكتملة')}</small><strong>{selectedBroker.completedCount}</strong></span><span><small>{t('Owner rating','تقييم المالك')}</small><strong>{selectedBroker.ownerRating??'—'}/5</strong></span><span><small>{t('Tenant rating','تقييم المستأجر')}</small><strong>{selectedBroker.tenantRating??'—'}/5</strong></span></div>
        <div className="broker-modal-actions"><button onClick={()=>document.getElementById('owner-mandates')?.scrollIntoView({behavior:'smooth',block:'start'})}>{t('Open related mandates','فتح التفويضات المرتبطة')}</button><button className="primary" onClick={()=>setSelectedBroker(undefined)}>{t('Done','تم')}</button></div>
      </section>
    </div>}
  </>;
}
