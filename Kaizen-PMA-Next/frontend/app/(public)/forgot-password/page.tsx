import type { Metadata } from 'next';
import { PublicAccess } from '@/components/access-layout';
import { ResetForm } from '@/components/auth';

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false, follow: false } };

export default function Page() {
  return <PublicAccess mode="reset"><ResetForm /></PublicAccess>;
}