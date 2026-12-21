'use client';

import { useEffect, useState } from 'react';
import type { Auth } from 'firebase/auth';
import { messageOf, request } from '@/lib/api';
import { useText } from '@/lib/language';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

type Firebase = { auth: Auth; sdk: typeof import('firebase/auth') };
let setup: Promise<Firebase> | undefined;

function initialize(): Promise<Firebase> {
  setup ??= Promise.all([import('firebase/app'), import('firebase/auth')])
    .then(([apps, sdk]) => {
      const name = 'kaizen-web';
      const app = apps.getApps().find((item) => item.name === name) ?? apps.initializeApp(config, name);
      let auth;
      try {
        auth = sdk.initializeAuth(app, {
          persistence: sdk.inMemoryPersistence,
          popupRedirectResolver: sdk.browserPopupRedirectResolver,
        });
      } catch (error) {
        if ((error as { code?: string }).code !== 'auth/already-initialized') throw error;
        auth = sdk.getAuth(app);
      }
      return { auth, sdk };
    });
  return setup;
}

const providers = [
  { name: 'Google', id: 'google', icon: 'https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg' },
  { name: 'Apple', id: 'apple', icon: 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/icons/apple.svg' },
] as const;

export function SocialButtons({ mode, onSuccess }: { mode: 'signin' | 'signup'; onSuccess: () => void }) {
  const configured = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
  const t = useText();
  const [firebase, setFirebase] = useState<Firebase>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!configured) return;
    let active = true;
    initialize().then((value) => { if (active) setFirebase(value); })
      .catch(() => { if (active) setStatus('Could not load Google and Apple sign-in.'); });
    return () => { active = false; };
  }, [configured]);

  async function signIn(providerId: 'google' | 'apple') {
    if (!firebase || busy) return;
    const { auth, sdk } = firebase;
    setBusy(true);
    setStatus('');
    let signedIn = false;

    try {
      const provider = providerId === 'google' ? new sdk.GoogleAuthProvider() : new sdk.OAuthProvider('apple.com');
      if (provider instanceof sdk.OAuthProvider) provider.addScope('email');
      const result = await sdk.signInWithPopup(auth, provider);
      await request('/auth/public/social', { method: 'POST', body: { idToken: await result.user.getIdToken() } });
      signedIn = true;
    } catch (error) {
      const hints: Record<string, string> = {
        'auth/unauthorized-domain': 'Add this hostname to Firebase Authorized domains.',
        'auth/operation-not-allowed': 'Enable this provider in Firebase Authentication.',
        'auth/popup-blocked': 'Allow the sign-in pop-up in your browser.',
        'auth/popup-closed-by-user': 'The sign-in window was closed.',
        'auth/account-exists-with-different-credential': 'Use the sign-in method already associated with this email.',
      };
      const code = (error as { code?: string } | null)?.code;
      setStatus((code && hints[code]) || messageOf(error));
    } finally {
      await sdk.signOut(auth).catch(() => {});
      setBusy(false);
    }

    if (signedIn) onSuccess();
  }

  // Without Firebase settings these buttons cannot work, so visitors are not shown them.
  if (!configured) return null;

  return <>
    <div className="social-buttons">
      {providers.map((provider) => <button type="button" className="btn btn-secondary" key={provider.id}
        disabled={!firebase || busy} onClick={() => signIn(provider.id)}>
        {/* These are provider marks rather than content photos. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={provider.icon} alt="" width="19" height="19" />
        {mode === 'signup' ? t(`Sign up with ${provider.name}`, `التسجيل عبر ${provider.name}`) : t(`Sign in with ${provider.name}`, `الدخول عبر ${provider.name}`)}
      </button>)}
    </div>
    {status && <p role="status" className="helper">{status}</p>}
    <div className="divider"><span>{t('or', 'أو')}</span></div>
  </>;
}
