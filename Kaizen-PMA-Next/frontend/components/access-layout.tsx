'use client';

import type { ReactNode } from 'react';
import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useText } from '@/lib/language';
import './access.css';
import './site-pages.css';

const publicHeadings = {
  login: ['Welcome to Kaizen', 'مرحبًا بك في كايزن', 'Sign in to explore properties and manage your own.', 'سجّل الدخول لاستكشاف العقارات وإدارة عقاراتك.'],
  signup: ['Create your account', 'أنشئ حسابك', 'We verify your phone and email first, then you set a password.', 'نتحقق من هاتفك وبريدك أولًا، ثم تعيّن كلمة المرور.'],
  reset: ['Reset your password', 'إعادة تعيين كلمة المرور', 'We will email you a code to set a new password.', 'سنرسل إلى بريدك رمزًا لتعيين كلمة مرور جديدة.'],
} as const;

export function PublicAccess({ mode, children }: { mode: keyof typeof publicHeadings; children: ReactNode }) {
  const t = useText();
  const [title, titleAr, description, descriptionAr] = publicHeadings[mode];
  return <div className="access-page"><div className="access-wrap">
    <AccessLayout title={t(title, titleAr)} description={t(description, descriptionAr)}>
      {children}
    </AccessLayout>
  </div></div>;
}

export function AccessLayout({ title, description, staff = false, children }: {
  title: string;
  description: string;
  staff?: boolean;
  children: ReactNode;
}) {
  return <div className="access-layout">
    <section className="access-card" aria-labelledby="access-title">
      <header className="access-heading">
        <div>
          <p className="access-category">{staff ? 'Kaizen staff' : 'Kaizen PMA'}</p>
          <h1 id="access-title">{title}</h1>
          <p>{description}</p>
        </div>
        <span className="access-icon"><ShieldCheck size={22} aria-hidden="true" /></span>
      </header>
      {children}
    </section>

    {staff && <aside className="access-side">
        <p className="access-category">Private staff portal</p>
        <h2>Staff account access</h2>
        <ul className="access-side-list">
          <li><LockKeyhole size={19} aria-hidden="true" /><div>
            <strong>Staff access key</strong><p>Enter the key at the private gateway.</p>
          </div></li>
          <li><ShieldCheck size={19} aria-hidden="true" /><div>
            <strong>Staff account</strong><p>Use your work email and password. New accounts require an invitation.</p>
          </div></li>
          <li><KeyRound size={19} aria-hidden="true" /><div>
            <strong>Password recovery</strong><p>Use the code sent to your registered staff mailbox.</p>
          </div></li>
        </ul>
    </aside>}
  </div>;
}