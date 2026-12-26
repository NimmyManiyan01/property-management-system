'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock3, LockKeyhole, Mail, Phone, ShieldCheck, XCircle } from 'lucide-react';
import { ApiError, api, label, money, type MaintenanceWorkOrder } from '../api';

export default function MaintenanceReviewWorkspace() {
  const [user,setUser]=useState<'owner'|'admin'>('owner');
  const [password,setPassword]=useState('');
  const [rows,setRows]=useState<MaintenanceWorkOrder[]>([]);
  const [authenticated,setAuthenticated]=useState(false);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [notes,setNotes]=useState<Record<string,string>>({});

  async function load() {
    setLoading(true);setError('');
    try {
      setRows(await api.maintenanceApprovals());
      setAuthenticated(true);
    } catch(failure) {
      if(failure instanceof ApiError&&(failure.status===401||failure.status===403)) {
        setAuthenticated(false);setRows([]);
      } else setError(failure instanceof Error?failure.message:'Could not load maintenance approvals.');
    } finally { setLoading(false); }
  }
  useEffect(()=>{ void load(); },[]);

  async function signIn(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError('');
    try { await api.login(user,password);await load(); }
    catch(failure) { setError(failure instanceof ApiError&&failure.status===401?'Check the demo password.':failure instanceof Error?failure.message:'Sign-in failed.'); }
    finally { setBusy(false); }
  }

  async function decide(row:MaintenanceWorkOrder,decision:'APPROVED'|'REJECTED') {
    setBusy(true);setError('');setMessage('');
    try {
      await api.approveMaintenance(row.workId,{decision,note:notes[row.workId]??'',version:row.version});
      setMessage(row.closureStatus==='PENDING_OWNER'
        ?(decision==='APPROVED'?'Work order closed and closure approval recorded.':'More work requested. The agent can continue service and request closure again.')
        :(decision==='APPROVED'?'Vendor approved and assigned to the work order.':'Proposal rejected. The agent can revise and resubmit it.'));
      await load();
    } catch(failure) { setError(failure instanceof Error?failure.message:'The approval could not be recorded.'); }
    finally { setBusy(false); }
  }

  if(loading&&!authenticated) return <main className="review-shell"><section className="panel review-panel"><p>Loading maintenance approvals...</p></section></main>;
  if(!authenticated) return <main className="review-shell"><section className="panel review-panel">
    <div className="review-login-heading"><div className="asset-icon"><LockKeyhole size={22}/></div><div><h1>Maintenance approvals</h1><p className="review-subtitle">Review proposed vendors, quotes and service-level dates before work is assigned.</p></div></div>
    {error&&<p className="flash error" role="alert">{error}</p>}
    <form className="review-login" onSubmit={signIn}>
      <label>Review as<select value={user} onChange={event=>setUser(event.target.value as typeof user)}><option value="owner">Property Owner</option><option value="admin">Company Admin</option></select></label>
      <label>Demo password<input type="password" value={password} onChange={event=>setPassword(event.target.value)} required/></label>
      <button className="primary" disabled={busy}>{busy?'Opening approval queue...':'Open approval queue'}</button>
    </form>
  </section></main>;

  return <main className="review-shell"><section className="review-panel maintenance-review-shell">
    <div className="inline between"><div><div className="eyebrow"><ShieldCheck size={15}/> Controlled decision queue</div><h1>Maintenance approvals</h1><p className="review-subtitle">Owner and Company Admin decisions are recorded before a vendor can start work.</p></div><span className="badge gold"><LockKeyhole size={13}/> {user==='owner'?'Owner review':'Admin review'}</span></div>
    {message&&<p className="flash" role="status">{message}</p>}{error&&<p className="flash error" role="alert">{error}</p>}
    <div className="maintenance-review-kpis"><div><small>Pending decisions</small><strong>{rows.length}</strong><span>{rows.length?'Requires review':'Queue clear'}</span></div><div><small>Control policy</small><strong>2-step</strong><span>Proposal → approval</span></div><div><small>Auditability</small><strong>100%</strong><span>Every decision logged</span></div></div>
    {!rows.length?<section className="maintenance-review-empty"><CheckCircle2 size={28}/><h2>No pending proposals</h2><p>When an agent submits a verified vendor, the quote and SLA will appear here for review.</p></section>
      :<div className="maintenance-review-list">{rows.map(row=><article className="maintenance-approval-card" key={row.workId}>
        <div className="inline between"><div><small>{row.propertyName}</small><h2>{row.title}</h2><p>Work order · {row.currency} · {label(row.workStatus)}</p></div><span className="badge gold"><Clock3 size={13}/> {row.closureStatus==='PENDING_OWNER'?'Closure approval required':'Pending owner decision'}</span></div>
        <div className="maintenance-approval-vendor"><div className="maintenance-review-avatar">{row.vendorCompany?.split(/\s+/).map(word=>word[0]).join('').slice(0,2).toUpperCase()}</div><div><small>Proposed service partner</small><strong>{row.vendorCompany}</strong><span>{row.vendorName} · {row.vendorTrade}</span></div>{row.vendorVerified&&<span className="badge green"><ShieldCheck size={13}/> Verified</span>}</div>
        <div className="maintenance-approval-facts"><span><small>Quoted amount</small><strong>{row.quoteAmount!=null?money(row.quoteAmount,row.currency):'Not provided'}</strong></span><span><small>SLA due date</small><strong>{row.slaDueOn??'Not provided'}</strong></span><span><small>Vendor rating</small><strong>{row.vendorRating!=null?`${row.vendorRating}/5`:'Not rated'}</strong></span></div>
        <div className="maintenance-review-contact">{row.vendorPhone&&<a href={`tel:${row.vendorPhone}`}><Phone size={14}/> {row.vendorPhone}</a>}{row.vendorEmail&&<a href={`mailto:${row.vendorEmail}`}><Mail size={14}/> {row.vendorEmail}</a>}</div>
        {row.closureStatus==='PENDING_OWNER'?<p className="maintenance-review-note"><strong>Agent action:</strong> Service has been marked ready for closure. Confirm the work is complete or request more work.</p>:row.proposalNote&&<p className="maintenance-review-note"><strong>Agent note:</strong> {row.proposalNote}</p>}
        <label className="maintenance-decision-note">Decision note (optional)<textarea rows={2} maxLength={1200} value={notes[row.workId]??''} onChange={event=>setNotes(current=>({...current,[row.workId]:event.target.value}))} placeholder="Add the reason for approval or requested changes..."/></label>
        <div className="maintenance-approval-actions"><button disabled={busy} onClick={()=>void decide(row,'REJECTED')}><XCircle size={15}/> {row.closureStatus==='PENDING_OWNER'?'Request more work':'Request changes'}</button><button className="primary" disabled={busy} onClick={()=>void decide(row,'APPROVED')}><CheckCircle2 size={15}/> {row.closureStatus==='PENDING_OWNER'?'Approve closure':'Approve & assign vendor'}</button></div>
      </article>)}</div>}
  </section></main>;
}
