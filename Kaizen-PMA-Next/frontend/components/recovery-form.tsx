'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { checkPassword, fields, messageOf, request } from '@/lib/api';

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
  const endpoint = '/auth/' + scope + '/recovery';

  useEffect(() => {
    const { hostname } = window.location;
    setLoopback(hostname === 'localhost' || hostname === '127.0.0.1');
  }, []);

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
      setError(messageOf(failure));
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
          Password updated. Sign in with your new password.
        </p>

        {onDone
          ? <button type="button" className="btn btn-primary" onClick={onDone}>
              Back to staff sign in
            </button>
          : <Link className="btn btn-primary" href="/login">Back to sign in</Link>}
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
                Local test OTP <strong>{challenge.localCode}</strong>
                <p>Enter this code within {Math.ceil(challenge.expiresInSeconds / 60)} minutes.</p>
              </div>
            ) : (
              <p className="notice" role="status">
                If a matching account exists, a reset code will be sent to its registered email.
                That code expires in 15 minutes.
              </p>
            )}

            <label>
              {challenge ? 'Reset OTP' : 'Reset code'}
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
              New password
              <input name="password" type="password" required minLength={12}
                maxLength={72} autoComplete="new-password" />
            </label>

            <label>
              Confirm new password
              <input name="confirmPassword" type="password" required minLength={12}
                maxLength={72} autoComplete="new-password" />
            </label>

            <p className="helper">
              Use at least 12 characters with lowercase, uppercase, a number, and a special character.
            </p>
          </>
        ) : (
          <>
            <label>
              {staff ? 'Staff email' : 'Email or registered phone'}
              <input
                name="identifier"
                type={staff ? 'email' : 'text'}
                autoComplete="username"
                maxLength={254}
                required
                placeholder={staff ? 'name@company.test' : 'Email or +974…'}
              />
            </label>

            {loopback && (
              <label>
                <input
                  type="checkbox"
                  checked={useLocal}
                  disabled={busy}
                  onChange={event => setUseLocal(event.target.checked)}
                />
                Show test OTP in this browser
              </label>
            )}

            {useLocal && (
              <label>
                Local recovery key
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
          {busy ? (sent ? 'Saving…' : 'Requesting…')
            : sent ? 'Save new password'
            : useLocal ? 'Generate reset OTP'
            : 'Send reset code'}
        </button>
      </form>

      <div className="auth-links">
        {sent && (
          <button className="text-button" type="button" disabled={busy} onClick={startAgain}>
            Request another code
          </button>
        )}
        {!staff && <Link href="/login">Back to sign in</Link>}
      </div>
    </>
  );
}