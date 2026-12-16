import type { Metadata } from 'next';
import { AccessLayout } from '@/components/access-layout';
import { requireStaffView } from '@/lib/staff-view';

export const metadata: Metadata = { title: 'Staff access', robots: { index: false, follow: false } };

export default async function StaffAccess() {
  await requireStaffView();

  return <main className="staff-background">
    <section className="panel staff-panel">
      <AccessLayout title="Staff access" description="Enter your staff access key to open the Kaizen staff portal." staff>
        <form className="form" action="/staff/access" method="post">
          <label>Staff access key
            <input name="key" type="password" maxLength={64} required autoComplete="off" />
          </label>
          <button className="btn btn-primary">Continue</button>
        </form>
      </AccessLayout>
    </section>
  </main>;
}