import type { Metadata } from 'next';
import { PublicAccess } from '@/components/access-layout';
import { SignUpForm } from '@/components/auth';

export const metadata: Metadata = { title: 'Create an account', robots: { index: false, follow: false } };

export default function Page() {
  return <PublicAccess mode="signup"><SignUpForm /></PublicAccess>;
}