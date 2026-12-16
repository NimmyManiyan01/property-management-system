'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { checkPassword, fields, messageOf, request } from '@/lib/api';
import { RecoveryForm } from './recovery-form';
import { SocialButtons } from './social';

type Channel = 'PHONE' | 'EMAIL';
type Challenge = { localCode?: string; expiresInSeconds: number };

export function SignInForm({ onSuccess }: { onSuccess?: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const done = onSuccess ?? (() => location.assign('/properties'));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');

    try {
      await request('/auth/public/login', {
        method: 'POST',
        body: { identifier: fields(data, 'identifier'), password: fields(data, 'password') },
      });
      done();
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <SocialButtons mode="signin" onSuccess={done} />
    <form onSubmit={submit} className="form">
      <label>Full name or email
        <input name="identifier" maxLength={254} autoComplete="username" required />
      </label>
      <label>Password
        <input name="password" type="password" maxLength={72} autoComplete="current-password" required />
      </label>
      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
    <div className="auth-links">
      <Link href="/forgot-password">Forgot password?</Link>
      <Link href="/signup">Create an account</Link>
    </div>
  </>;
}

function OtpChallenge({ channel, recipient, verified, onVerified }: {
  channel: Channel;
  recipient: string;
  verified: boolean;
  onVerified: (recipient: string) => void;
}) {
  const [challenge, setChallenge] = useState<{ recipient: string; value: Challenge }>();
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const currentRecipient = useRef(recipient);

  const issued = challenge?.recipient === recipient ? challenge.value : undefined;
  const label = channel === 'PHONE' ? 'phone' : 'email';
  const valid = channel === 'PHONE'
    ? /^\+[1-9][0-9]{7,14}$/.test(recipient)
    : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient);

  // Keep this component mounted when the user edits a digit.
  useEffect(() => {
    currentRecipient.current = recipient;
    setChallenge(undefined);
    setCode('');
    setError('');
  }, [recipient]);

  useEffect(() => {
    if (!deadline || verified) return;

    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    }, 220);

    return () => window.clearInterval(timer);
  }, [deadline, verified]);

  async function send() {
    if (!valid || busy || seconds > 0) return;
    setBusy(true);
    setError('');

    try {
      const value = await request<Challenge>('/auth/public/otp/request?purpose=signup', {
        method: 'POST',
        body: { channel, destination: recipient },
      });

      if (!value || !Number.isFinite(value.expiresInSeconds)) {
        throw new Error('The verification service did not return a challenge.');
      }
      if (currentRecipient.current === recipient) setChallenge({ recipient, value });
      setCode('');
      setDeadline(Date.now() + 30_000);
      setSeconds(30);
    } catch (failure) {
      if (currentRecipient.current === recipient) setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!issued || busy) return;
    if (!/^[0-9]{6}$/.test(code)) {
      setError('Enter the six-digit OTP.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await request('/auth/public/otp/verify?purpose=signup', {
        method: 'POST',
        body: { channel, destination: recipient, code },
      });
      if (currentRecipient.current === recipient) {
        setChallenge(undefined);
        setCode('');
        onVerified(recipient);
      }
    } catch (failure) {
      if (currentRecipient.current === recipient) setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  if (verified) return <p className="notice success" role="status">
    {channel === 'PHONE' ? 'Phone number verified' : 'Email ID verified'}
  </p>;

  return <div className="otp-flow">
    <button type="button" className="btn btn-secondary"
      disabled={!valid || busy || seconds > 0} onClick={send}>
      {seconds > 0 ? `Resend OTP (${seconds}s)` : issued ? 'Resend OTP' : `Generate ${label} OTP`}
    </button>

    {issued && <>
      {issued.localCode && <p className="otp-code" role="status">
        Local test OTP <strong>{issued.localCode}</strong>
      </p>}
      <label>{channel === 'PHONE' ? 'Phone' : 'Email'} OTP
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
          onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ''))} />
      </label>
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={verify}>
        Verify {label}
      </button>
    </>}

    {error && <p className="notice error" role="alert">{error}</p>}
  </div>;
}

export function SignUpForm() {
  const [country, setCountry] = useState('+974');
  const [number, setNumber] = useState('');
  const [email, setEmail] = useState('');
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [passwordEpoch, setPasswordEpoch] = useState(0);

  const phone = country.trim() + number.trim();
  const address = email.trim().toLowerCase();
  const phoneReady = Boolean(phone && verifiedPhone === phone);
  const emailReady = Boolean(address && verifiedEmail === address);
  const ready = phoneReady && emailReady;

  function invalidate(channel: Channel) {
    if (channel === 'PHONE') setVerifiedPhone('');
    else setVerifiedEmail('');
    setNotice('');
    setPasswordEpoch(value => value + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;

    const data = new FormData(event.currentTarget);
    const password = fields(data, 'password');
    const confirmPassword = fields(data, 'confirmPassword');
    setBusy(true);
    setError('');

    try {
      checkPassword(password, confirmPassword);
      await request('/auth/public/signup', {
        method: 'POST',
        body: {
          firstName: fields(data, 'firstName'),
          lastName: fields(data, 'lastName'),
          phone,
          email: address,
          password,
          confirmPassword,
        },
      });
      location.assign('/properties');
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <SocialButtons mode="signup" onSuccess={() => location.assign('/properties')} />

    <form onSubmit={submit} className="form">
      <div className="two-fields">
        <label>First name<input name="firstName" maxLength={60} autoComplete="given-name" required /></label>
        <label>Last name<input name="lastName" maxLength={60} autoComplete="family-name" required /></label>
      </div>

      <fieldset>
        <legend>Phone verification</legend>
        <div className="phone-fields">
          <label>Country code
            <input type="tel" value={country} pattern="\+[1-9][0-9]{0,2}" maxLength={4}
              autoComplete="tel-country-code" required
              onChange={event => { setCountry(event.target.value); invalidate('PHONE'); }} />
          </label>
          <label>Phone number
            <input type="tel" inputMode="numeric" value={number} pattern="[0-9]{4,14}" maxLength={14}
              autoComplete="tel-national" required
              onChange={event => { setNumber(event.target.value.replace(/[^0-9]/g, '')); invalidate('PHONE'); }} />
          </label>
        </div>

        <OtpChallenge channel="PHONE" recipient={phone} verified={phoneReady}
          onVerified={value => { setVerifiedPhone(value); setNotice('Phone number verified'); }} />
      </fieldset>

      <fieldset>
        <legend>Email verification</legend>
        <label>Email address
          <input type="email" value={email} maxLength={254} autoComplete="email" required
            onChange={event => { setEmail(event.target.value); invalidate('EMAIL'); }} />
        </label>
        <OtpChallenge channel="EMAIL" recipient={address} verified={emailReady}
          onVerified={value => { setVerifiedEmail(value); setNotice('Email ID verified'); }} />
      </fieldset>

      {!ready && <p className="helper">Verify your phone and email to enable registration.</p>}
      <fieldset key={passwordEpoch} disabled={!ready}>
        <legend>Set your password</legend>
        <label>Password<input name="password" type="password" minLength={12} maxLength={72}
          autoComplete="new-password" required /></label>
        <label>Confirm password<input name="confirmPassword" type="password" minLength={12} maxLength={72}
          autoComplete="new-password" required /></label>
        <p className="helper">Use at least 12 characters with lowercase, uppercase, a number, and a special character.</p>
      </fieldset>

      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={!ready || busy}>
        {busy ? 'Creating account…' : 'Register'}
      </button>
    </form>

    {notice && <dialog className="modal verify-dialog" aria-label="Verification result"
      ref={node => { if (node && !node.open) node.showModal(); }}
      onClose={() => setNotice('')}>
      <p>{notice}</p>
      <button type="button" className="btn btn-primary" onClick={() => setNotice('')} autoFocus>OK</button>
    </dialog>}

    <p className="auth-links"><Link href="/login">Already have an account? Sign in</Link></p>
  </>;
}

export function ResetForm() {
  return <RecoveryForm scope="public" />;
}