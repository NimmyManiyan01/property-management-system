import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AccountCard, AccountPage } from '@/components/account-page';

export const metadata: Metadata = { title: 'Sign in or register', robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense fallback={<AccountCard register={false} />}><AccountPage /></Suspense>;
}
