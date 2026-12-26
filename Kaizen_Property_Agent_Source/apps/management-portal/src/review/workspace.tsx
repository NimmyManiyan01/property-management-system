'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { ApiError, api, type ProfilePhotoReview } from '../api';

export default function ReviewWorkspace() {
  const [user,setUser]=useState('admin');
  const [password,setPassword]=useState('');
  const [rows,setRows]=useState<ProfilePhotoReview[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');

  const load=async()=>{
    setLoading(true);setError('');
    try { setRows(await api.profilePhotoReviews()); }
    catch(failure) {
      if(failure instanceof ApiError&&(failure.status===401||failure.status===403)) setRows([]);
      else setError(failure instanceof Error?failure.message:'Could not load profile photo reviews.');
    } finally { setLoading(false); }
  };
  useEffect(()=>{ void load(); },[]);

  async function signIn(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError('');
    try { await api.login(user,password);await load(); }
    catch(failure) { setError(failure instanceof ApiError&&failure.status===401?'Check the demo password.':failure instanceof Error?failure.message:'Sign-in failed.'); }
    finally { setBusy(false); }
  }

  async function consent(row:ProfilePhotoReview,approved:boolean) {
    setBusy(true);setError('');setMessage('');
    try {
      await api.adminPhotoConsent(row.username,approved);
      setMessage(approved?'Company Admin approval recorded. The photo is now public.':'Company Admin approval revoked.');
      await load();
    } catch(failure) { setError(failure instanceof Error?failure.message:'Consent could not be recorded.'); }
    finally { setBusy(false); }
  }

  if(loading&&!rows.length) return <main className="review-shell"><section className="panel review-panel"><p>Loading photo approvals…</p></section></main>;
  if(!rows.length) return <main className="review-shell"><section className="panel review-panel"><h1>Profile photo approvals</h1><p className="review-subtitle">Only Company Admin can verify and publish agent profile photos.</p>{error&&<p className="flash error">{error}</p>}<form className="review-login" onSubmit={signIn}><label>Review as<select value={user} onChange={event=>setUser(event.target.value)}><option value="admin">Company Admin</option></select></label><label>Demo password<input type="password" value={password} onChange={event=>setPassword(event.target.value)} required/></label><button className="primary" disabled={busy}>Open approval queue</button></form></section></main>;
  return <main className="review-shell"><section className="review-panel"><div className="inline between"><div><h1>Profile photo approvals</h1><p className="review-subtitle">Company Admin verification controls public broker profile photos.</p></div><span className="badge gold"><LockKeyhole size={13}/> Admin controlled</span></div>{message&&<p className="flash">{message}</p>}{error&&<p className="flash error">{error}</p>}<div className="review-list">{rows.map(row=><article className="panel review-card" key={row.username}><div><h2>{row.displayName}</h2><p>{row.agency} · {row.username}</p></div><div className="review-consent-grid"><span><small>Admin approval</small><strong className={row.adminConsent?'review-ok':''}>{row.adminConsent?'Approved':'Pending'}</strong></span><span><small>Visibility</small><strong>{row.visibility}</strong></span></div><div className="review-card-actions"><button disabled={busy} onClick={()=>void consent(row,!row.adminConsent)}>{row.adminConsent?'Revoke admin approval':'Approve and publish'}</button>{row.visibility==='PUBLIC'&&<span className="badge green"><CheckCircle2 size={13}/> Public</span>}{row.adminConsent&&<span className="badge green"><ShieldCheck size={13}/> Verified</span>}</div></article>)}</div></section></main>;
}
