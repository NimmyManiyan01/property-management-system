import type { Metadata } from 'next';
import { PublicAccess } from '@/components/access-layout';
import { SignInForm } from '@/components/auth';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false, follow: false } };

export default function Page() {
  return <PublicAccess mode="login"><SignInForm /></PublicAccess>;
}