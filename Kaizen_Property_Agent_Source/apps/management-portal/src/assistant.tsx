'use client';

import { useEffect,useRef,useState,type FormEvent } from 'react';
import { Sparkles, X } from 'lucide-react';
import { api,type DraftMode,type Models,type Property,type Unit,type Work } from './api';

const modes:Record<DraftMode,string>={
  LISTING:'Listing drafter', ENQUIRY_SUMMARY:'Enquiry summary', VIEWING_CHECKLIST:'Viewing checklist',
  EXPIRY_FOLLOW_UP:'Lease expiry follow-up', OWNER_UPDATE:'Owner update draft', VACANCY_ACTIONS:'Vacancy next actions',
};

export default function Assistant({properties,units,work,defaultMode,close}:{
  properties:Property[];units:Unit[];work:Work[];defaultMode:DraftMode;close:()=>void;
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [mode,setMode]=useState<DraftMode>(defaultMode);
  const [property,setProperty]=useState(properties[0]?.id??'');
  const [draft,setDraft]=useState<Models['Draft']>();
  const [content,setContent]=useState('');
  const [language,setLanguage]=useState('en');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const requiresUnit=['LISTING','VIEWING_CHECKLIST','VACANCY_ACTIONS'].includes(mode);
  const requiresWork=['ENQUIRY_SUMMARY','EXPIRY_FOLLOW_UP'].includes(mode);
  const unitOptions=units.filter(unit=>unit.propertyId===property&&(mode==='VIEWING_CHECKLIST'||unit.occupancy==='VACANT'));
  const workOptions=work.filter(row=>row.propertyId===property&&row.kind===(mode==='ENQUIRY_SUMMARY'?'ENQUIRY':'LEASE'));

  useEffect(()=>{ dialog.current?.showModal(); },[]);
  function reset(){setDraft(undefined);setContent('');setMessage('');}
  async function generate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);reset();
    const fields=new FormData(event.currentTarget);
    try {
      const result=await api.draft({
        mode,propertyId:property,language,
        ...(requiresUnit?{unitId:String(fields.get('unit'))}:{}),
        ...(requiresWork?{workId:String(fields.get('work'))}:{}),
      });
      setDraft(result); setContent(result.text??'');
    } catch(error) { setMessage(error instanceof Error?error.message:'Draft unavailable.'); }
    finally { setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(content); setMessage('Draft copied.'); }
    catch { setMessage('Clipboard unavailable. Select the draft text to copy it manually.'); }
  }

  return <dialog ref={dialog} className="assistant-drawer" onCancel={event=>{event.preventDefault();close();}} aria-labelledby="assistant-title">
    <div className="inline between"><h2 id="assistant-title"><Sparkles size={19}/> AI Assistant</h2><button className="icon-button" aria-label="Close assistant" onClick={close}><X size={20}/></button></div>
    <p>Prepare editable drafts from your assigned portfolio.</p>
    <form onSubmit={generate}>
      <fieldset disabled={busy}>
        <label>Task<select aria-label="Task" value={mode} onChange={e=>{setMode(e.target.value as DraftMode);reset();}}>
          {Object.entries(modes).map(([key,text])=><option key={key} value={key}>{text}</option>)}</select></label>
        <label>Property<select aria-label="Property" required value={property} onChange={e=>{setProperty(e.target.value);reset();}}>
          <option value="">Select property</option>{properties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        {requiresUnit&&<label>Unit<select aria-label="Unit" required name="unit" key={property+mode} onChange={reset}>
          <option value="">Select unit</option>{unitOptions.map(u=><option key={u.id} value={u.id}>{u.label}</option>)}</select></label>}
        {requiresWork&&<label>Record<select aria-label="Record" required name="work" key={property+mode} onChange={reset}>
          <option value="">Select record</option>{workOptions.map(w=><option key={w.id} value={w.id}>{w.title}</option>)}</select></label>}
        <label>Draft language<select aria-label="Draft language" value={language} onChange={e=>{setLanguage(e.target.value);reset();}}><option value="en">English</option><option value="ar">العربية</option></select></label>
        <button className="primary" disabled={!property}>{busy?'Preparing draft…':'Generate draft'}</button>
      </fieldset>
    </form>
    {draft&&<div className="draft-result">
      <span className="badge gold">{draft.provider==='OLLAMA'?'Ollama draft':draft.provider==='TEMPLATE_FALLBACK'?'Template · model unavailable':'Template draft'}</span>
      <label>Editable draft<textarea aria-label="Editable draft" rows={9} value={content} dir={language==='ar'?'rtl':'ltr'} onChange={e=>setContent(e.target.value)}/></label>
      <p className="sources">Sources {draft.sources?.join(' · ')}</p><button onClick={copy}>Copy draft</button>
    </div>}
    {message&&<p role="status">{message}</p>}
  </dialog>;
}
