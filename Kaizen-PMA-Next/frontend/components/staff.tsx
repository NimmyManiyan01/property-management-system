'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { currentAccount, fields, messageOf, request, type Account } from '@/lib/api';
import { AccessLayout } from './access-layout';
import { CompanyAdmin } from './company-admin';
import { RecoveryForm } from './recovery-form';

type Mode = 'login' | 'signup' | 'reset';

export function StaffWorkspace() {
  const [account, setAccount] = useState<Account | null | undefined>();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    currentAccount()
      .then(profile => { if (active) setAccount(profile); })
      .catch(failure => { if (active) setError(messageOf(failure)); });

    return () => { active = false; };
  }, []);

  function select(next: Mode) {
    setMode(next);
    setError('');
    setStatus('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === 'reset') return;

    const data = new FormData(event.currentTarget);
    setError('');
    setStatus('');
    setBusy(true);

    try {
      const credentials = { email, password: fields(data, 'password') };

      if (mode === 'signup') {
        const invitation = fields(data, 'invitation').trim();
        const endpoint = /^kaa_[A-Za-z0-9_-]{43}$/.test(invitation)
          ? '/auth/staff/specialist-signup'
          : '/auth/staff/signup';

        await request(endpoint, { method: 'POST', body: { ...credentials, invitation } });
        setMode('login');
        setStatus('Staff account created. Sign in with your new password.');
      } else {
        setAccount(await request<Account>('/auth/staff/login', {
          method: 'POST', body: credentials,
        }));
      }
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError('');

    try {
      await request('/auth/logout', { method: 'POST' });
      setAccount(null);
      setEmail('');
      select('login');
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  if (account === undefined) return <>
    <h1>Welcome to Kaizen</h1>
    <p className={error ? 'notice error' : 'helper'} role="status">
      {error || 'Checking your staff session…'}
    </p>
  </>;

  if (account?.accountType === 'STAFF') return <>
    <CompanyAdmin email={account.email} onSignOut={signOut} signingOut={busy} />
    {error && <p className="notice error" role="alert">{error}</p>}
  </>;

  const signup = mode === 'signup';
  const title = mode === 'reset' ? 'Reset your staff password'
    : signup ? 'Create a staff account' : 'Welcome to Kaizen';
  const description = mode === 'reset' ? 'Request a reset code for your registered staff email.'
    : signup ? 'Redeem your staff invitation to create an account.'
    : 'Sign in to the private staff workspace.';

  return <AccessLayout title={title} description={description} staff>
    <nav className="access-tabs" aria-label="Staff account">
      <button type="button" disabled={busy} aria-pressed={mode === 'login'} onClick={() => select('login')}>
        Sign in
      </button>
      <button type="button" disabled={busy} aria-pressed={signup} onClick={() => select('signup')}>
        Accept invitation
      </button>
      <button type="button" disabled={busy} aria-pressed={mode === 'reset'} onClick={() => select('reset')}>
        Forgot password?
      </button>
    </nav>

    {mode === 'reset' ? <RecoveryForm scope="staff" onDone={() => select('login')} /> : <>
      {status && <p className="notice success" role="status">{status}</p>}

      <form key={mode} className="form" onSubmit={submit}>
        <label>Staff email
          <input name="email" type="email" value={email} maxLength={254} autoComplete="username"
            onChange={event => setEmail(event.target.value)} required />
        </label>
        <label>Password
          <input name="password" type="password" minLength={signup ? 12 : 1} maxLength={72}
            autoComplete={signup ? 'new-password' : 'current-password'} required />
        </label>
        {signup && <label>Staff invitation
          <input name="invitation" type="password" maxLength={256} autoComplete="off" required />
        </label>}
        {error && <p className="notice error" role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Please wait…' : signup ? 'Create staff account' : 'Sign in'}
        </button>
      </form>
    </>}
  </AccessLayout>;
}