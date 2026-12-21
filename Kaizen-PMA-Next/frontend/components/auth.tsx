'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { checkPassword, fields, messageOf, request } from '@/lib/api';
import { useArabic, useText } from '@/lib/language';
import { CountryCode, defaultCountry } from './country-code';
import { RecoveryForm } from './recovery-form';
import { SocialButtons } from './social';

type Channel = 'PHONE' | 'EMAIL';
type Challenge = { localCode?: string; expiresInSeconds: number };

export function SignInForm({ onSuccess }: { onSuccess?: () => void }) {
  const t = useText();
  const arabic = useArabic();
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
      setError(messageOf(failure, arabic));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <SocialButtons mode="signin" onSuccess={done} />
    <form onSubmit={submit} className="form">
      <label>{t('Full name or email', 'الاسم الكامل أو البريد الإلكتروني')}
        <input name="identifier" maxLength={254} autoComplete="username" required />
      </label>
      <label>{t('Password', 'كلمة المرور')}
        <input name="password" type="password" maxLength={72} autoComplete="current-password" required />
      </label>
      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? t('Signing in…', 'جارٍ الدخول…') : t('Sign in', 'تسجيل الدخول')}</button>
    </form>
    <div className="auth-links">
      <Link href="/forgot-password">{t('Forgot password?', 'نسيت كلمة المرور؟')}</Link>
    </div>
  </>;
}

function OtpChallenge({ channel, recipient, verified, onVerified }: {
  channel: Channel;
  recipient: string;
  verified: boolean;
  onVerified: (recipient: string) => void;
}) {
  const t = useText();
  const arabic = useArabic();
  const [challenge, setChallenge] = useState<{ recipient: string; value: Challenge }>();
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const currentRecipient = useRef(recipient);

  const issued = challenge?.recipient === recipient ? challenge.value : undefined;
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
      if (currentRecipient.current === recipient) setError(messageOf(failure, arabic));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!issued || busy) return;
    if (!/^[0-9]{6}$/.test(code)) {
      setError(messageOf(new Error('Enter the six-digit OTP.'), arabic));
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
      if (currentRecipient.current === recipient) setError(messageOf(failure, arabic));
    } finally {
      setBusy(false);
    }
  }

  if (verified) return <p className="notice success" role="status">
    {channel === 'PHONE' ? t('Phone number verified', 'تم التحقق من رقم الهاتف') : t('Email verified', 'تم التحقق من البريد الإلكتروني')}
  </p>;

  return <div className="otp-flow">
    <button type="button" className="btn btn-secondary"
      disabled={!valid || busy || seconds > 0} onClick={send}>
      {seconds > 0 ? `${t('Send again', 'إعادة الإرسال')} (${seconds})` : issued ? t('Send again', 'إعادة الإرسال') : channel === 'PHONE' ? t('Send phone code', 'إرسال رمز الهاتف') : t('Send email code', 'إرسال رمز البريد')}
    </button>

    {issued && <>
      {issued.localCode && <p className="otp-code" role="status">
        {t('Local test code', 'رمز اختبار محلي')} <strong>{issued.localCode}</strong>
      </p>}
      <label>{channel === 'PHONE' ? t('Phone code', 'رمز الهاتف') : t('Email code', 'رمز البريد')}
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
          onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ''))} />
      </label>
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={verify}>
        {t('Verify', 'تحقق')}
      </button>
    </>}

    {error && <p className="notice error" role="alert">{error}</p>}
  </div>;
}

export function SignUpForm() {
  const t = useText();
  const arabic = useArabic();
  const [country, setCountry] = useState(defaultCountry);
  const [number, setNumber] = useState('');
  const [email, setEmail] = useState('');
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [passwordEpoch, setPasswordEpoch] = useState(0);

  const phone = country.dial + number.trim();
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
      setError(messageOf(failure, arabic));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <SocialButtons mode="signup" onSuccess={() => location.assign('/properties')} />

    <form onSubmit={submit} className="form">
      <div className="two-fields">
        <label>{t('First name', 'الاسم الأول')}<input name="firstName" maxLength={60} autoComplete="given-name" required /></label>
        <label>{t('Last name', 'اسم العائلة')}<input name="lastName" maxLength={60} autoComplete="family-name" required /></label>
      </div>

      <fieldset>
        <legend>{t('Phone verification', 'التحقق من الهاتف')}</legend>
        <div className="phone-fields">
          <div className="country-field"><span>{t('Country code', 'رمز الدولة')}</span>
            <CountryCode value={country} arabic={arabic} onChange={choice => { setCountry(choice); invalidate('PHONE'); }} />
          </div>
          <label>{t('Phone number', 'رقم الهاتف')}
            <input type="tel" inputMode="numeric" value={number} pattern="[0-9]{4,14}" maxLength={14}
              autoComplete="tel-national" required
              onChange={event => { setNumber(event.target.value.replace(/[^0-9]/g, '')); invalidate('PHONE'); }} />
          </label>
        </div>

        <OtpChallenge channel="PHONE" recipient={phone} verified={phoneReady}
          onVerified={value => { setVerifiedPhone(value); setNotice(t('Phone number verified', 'تم التحقق من رقم الهاتف')); }} />
      </fieldset>

      <fieldset>
        <legend>{t('Email verification', 'التحقق من البريد')}</legend>
        <label>{t('Email address', 'البريد الإلكتروني')}
          <input type="email" value={email} maxLength={254} autoComplete="email" required
            onChange={event => { setEmail(event.target.value); invalidate('EMAIL'); }} />
        </label>
        <OtpChallenge channel="EMAIL" recipient={address} verified={emailReady}
          onVerified={value => { setVerifiedEmail(value); setNotice(t('Email verified', 'تم التحقق من البريد الإلكتروني')); }} />
      </fieldset>

      {!ready && <p className="helper">{t('Verify your phone and email to continue.', 'تحقق من هاتفك وبريدك للمتابعة.')}</p>}
      <fieldset key={passwordEpoch} disabled={!ready}>
        <legend>{t('Set your password', 'تعيين كلمة المرور')}</legend>
        <label>{t('Password', 'كلمة المرور')}<input name="password" type="password" minLength={12} maxLength={72}
          autoComplete="new-password" required /></label>
        <label>{t('Confirm password', 'تأكيد كلمة المرور')}<input name="confirmPassword" type="password" minLength={12} maxLength={72}
          autoComplete="new-password" required /></label>
        <p className="helper">{t('Use at least 12 characters with lowercase, uppercase, a number, and a special character.', 'استخدم 12 حرفًا على الأقل تشمل حرفًا صغيرًا وحرفًا كبيرًا ورقمًا ورمزًا.')}</p>
      </fieldset>

      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={!ready || busy}>
        {busy ? t('Creating account…', 'جارٍ إنشاء الحساب…') : t('Create account', 'إنشاء الحساب')}
      </button>
    </form>

    {notice && <dialog className="modal verify-dialog" aria-label={t('Verification result', 'نتيجة التحقق')}
      ref={node => { if (node && !node.open) node.showModal(); }}
      onClose={() => setNotice('')}>
      <p>{notice}</p>
      <button type="button" className="btn btn-primary" onClick={() => setNotice('')} autoFocus>{t('OK', 'حسنًا')}</button>
    </dialog>}
  </>;
}

export function ResetForm() {
  return <RecoveryForm scope="public" />;
}