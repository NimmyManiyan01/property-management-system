import type { Metadata } from 'next';
import { StaffWorkspace } from '@/components/staff';
import { requireStaffView } from '@/lib/staff-view';

export const metadata: Metadata = { title: 'Kaizen staff', robots: { index: false, follow: false } };

export default async function StaffPage() {
  await requireStaffView();
  return <main className="staff-background">
    <section className="panel staff-panel"><StaffWorkspace /></section>
  </main>;
}
