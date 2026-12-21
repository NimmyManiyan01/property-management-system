'use client';

import { useSearchParams } from 'next/navigation';
import { useText } from '@/lib/language';
import { PublicAccess } from './access-layout';
import { SignInForm, SignUpForm } from './auth';

/** One page for both: "Sign in" opens it as is, "Get Started" opens it on the Register tab. */
export function AccountPage() {
  const register = useSearchParams().get('mode') === 'register';
  return <AccountCard register={register} />;
}

export function AccountCard({ register }: { register: boolean }) {
  const t = useText();
  const tab = (active: boolean, address: string, label: string) =>
    <button type="button" aria-pressed={active} onClick={() => window.history.replaceState(null, '', address)}>{label}</button>;
  return <PublicAccess mode={register ? 'signup' : 'login'}>
    <div className="access-tabs" role="group" aria-label={t('Account', 'الحساب')}>
      {tab(!register, '/login', t('Sign in', 'تسجيل الدخول'))}
      {tab(register, '/login?mode=register', t('Register', 'إنشاء حساب'))}
    </div>
    {register ? <SignUpForm /> : <SignInForm />}
  </PublicAccess>;
}
