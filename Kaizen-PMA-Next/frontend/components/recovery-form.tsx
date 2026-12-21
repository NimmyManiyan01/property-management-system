'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { checkPassword, fields, messageOf, request } from '@/lib/api';
import { useArabic } from '@/lib/language';

type Challenge = {
  localCode: string;
  expiresInSeconds: number;
};

export function RecoveryForm({ scope, onDone }: {
  scope: 'public' | 'staff';
  onDone?: () => void;
}) {
  const [loopback, setLoopback] = useState(false);
  const [useLocal, setUseLocal] = useState(false);
  const [challenge, setChallenge] = useState<Challenge>();
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const staff = scope === 'staff';
  const arabic = useArabic() && !staff;
  const t = (en: string, ar: string) => (arabic ? ar : en);
  const endpoint = '/auth/' + scope + '/recovery';

  // Developers can open /forgot-password?test=1 on this computer to get a code without email.
  useEffect(() => {
    const { hostname } = window.location;
    const test = staff || new URLSearchParams(window.location.search).get('test') === '1';
    setLoopback(test && (hostname === 'localhost' || hostname === '127.0.0.1'));
  }, [staff]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');

    try {
      if (!sent) {
        const identifier = fields(data, 'identifier').trim();

        if (!identifier) {
          throw new Error('Enter your registered email or phone.');
        }

        const body = useLocal
          ? { identifier, localKey: fields(data, 'localKey').trim() }
          : { identifier };

        // Only an authorized local request returns a code in the API response.
        const result = await request<Challenge | undefined>(endpoint + '/request', {
          method: 'POST',
          expectedStatus: 202,
          body,
        });

        if (useLocal && (!result || !/^[0-9]{6}$/.test(result.localCode))) {
          throw new Error('Spring Boot did not return a local reset OTP.');
        }

        setChallenge(useLocal ? result : undefined);
        setSent(true);
        return;
      }

      const password = fields(data, 'password');
      const confirmPassword = fields(data, 'confirmPassword');
      const code = fields(data, 'code').trim();
      const format = challenge ? /^[0-9]{6}$/ : /^[A-Za-z0-9_-]{43}$/;

      if (!format.test(code)) {
        throw new Error(
          challenge ? 'Enter the six-digit OTP.' : 'Paste the complete code from the email.',
        );
      }

      checkPassword(password, confirmPassword);

      await request(endpoint + '/complete', {
        method: 'POST',
        expectedStatus: 204,
        body: { code, password, confirmPassword },
      });

      setChallenge(undefined);
      setDone(true);
    } catch (failure) {
      setError(messageOf(failure, arabic));
    } finally {
      setBusy(false);
    }
  }

  function startAgain() {
    setChallenge(undefined);
    setSent(false);
    setError('');
  }

  if (done) {
    return (
      <>
        <p className="notice success" role="status">
          {t('Password updated. Sign in with your new password.', 'تم تحديث كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.')}
        </p>

        {onDone
          ? <button type="button" className="btn btn-primary" onClick={onDone}>
              Back to staff sign in
            </button>
          : <Link className="btn btn-primary" href="/login">{t('Back to sign in', 'العودة لتسجيل الدخول')}</Link>}
      </>
    );
  }

  return (
    <>
      <form key={sent ? 'complete' : 'request'} className="form" onSubmit={submit}>
        {sent ? (
          <>
            {challenge ? (
              <div className="notice" role="status">
                {t('Local test code', 'رمز اختبار محلي')} <strong>{challenge.localCode}</strong>
                <p>{t(`Enter this code within ${Math.ceil(challenge.expiresInSeconds / 60)} minutes.`, `أدخل الرمز خلال ${Math.ceil(challenge.expiresInSeconds / 60)} دقائق.`)}</p>
              </div>
            ) : (
              <p className="notice" role="status">
                {t('If a matching account exists, a reset code will be sent to its registered email. That code expires in 15 minutes.', 'إذا وُجد حساب مطابق فسيُرسل رمز إلى بريده المسجل. تنتهي صلاحية الرمز خلال 15 دقيقة.')}
              </p>
            )}

            <label>
              {t('Reset code', 'رمز إعادة التعيين')}
              <input
                name="code"
                required
                minLength={challenge ? 6 : 43}
                maxLength={challenge ? 6 : 43}
                inputMode={challenge ? 'numeric' : 'text'}
                autoComplete="one-time-code"
                autoCapitalize="off"
                spellCheck={false}
              />
            </label>

            <label>
              {t('New password', 'كلمة المرور الجديدة')}
              <input name="password" type="password" required minLength={12}
                maxLength={72} autoComplete="new-password" />
            </label>

            <label>
              {t('Confirm new password', 'تأكيد كلمة المرور الجديدة')}
              <input name="confirmPassword" type="password" required minLength={12}
                maxLength={72} autoComplete="new-password" />
            </label>

            <p className="helper">
              {t('Use at least 12 characters with lowercase, uppercase, a number, and a special character.', 'استخدم 12 حرفًا على الأقل تشمل حرفًا صغيرًا وحرفًا كبيرًا ورقمًا ورمزًا.')}
            </p>
          </>
        ) : (
          <>
            <label>
              {staff ? 'Staff email' : t('Email or registered phone', 'البريد الإلكتروني أو الهاتف المسجل')}
              <input
                name="identifier"
                type={staff ? 'email' : 'text'}
                autoComplete="username"
                maxLength={254}
                required
                placeholder={staff ? 'name@company.test' : t('Email or +974…', 'البريد أو ‎+974…')}
              />
            </label>

            {loopback && (
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={useLocal}
                  disabled={busy}
                  onChange={event => setUseLocal(event.target.checked)}
                />
                {t('Show test code in this browser', 'عرض رمز الاختبار في هذا المتصفح')}
              </label>
            )}

            {useLocal && (
              <label>
                {t('Local recovery key', 'مفتاح الاسترداد المحلي')}
                <input
                  name="localKey"
                  type="password"
                  required
                  minLength={64}
                  maxLength={64}
                  pattern="[a-f0-9]{64}"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
            )}
          </>
        )}

        {error && <p className="notice error" role="alert">{error}</p>}

        <button className="btn btn-primary" disabled={busy}>
          {busy ? (sent ? t('Saving…', 'جارٍ الحفظ…') : t('Sending…', 'جارٍ الإرسال…'))
            : sent ? t('Save new password', 'حفظ كلمة المرور الجديدة')
            : useLocal ? t('Show reset code', 'عرض رمز إعادة التعيين')
            : t('Send reset code', 'إرسال رمز إعادة التعيين')}
        </button>
      </form>

      <div className="auth-links">
        {sent && (
          <button className="text-button" type="button" disabled={busy} onClick={startAgain}>
            {t('Request another code', 'طلب رمز آخر')}
          </button>
        )}
        {!staff && <Link href="/login">{t('Back to sign in', 'العودة لتسجيل الدخول')}</Link>}
      </div>
    </>
  );
}