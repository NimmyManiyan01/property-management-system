import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Building2, KeyRound, LockKeyhole, MapPin, ShieldCheck, Wrench } from 'lucide-react';
import { demoPortfolio } from './operations/demo-photos';
import './access.css';

type PublicAccessMode = 'login' | 'signup' | 'reset';

const publicTabs = [
  ['login', '/login', 'Sign in'],
  ['signup', '/signup', 'Register'],
  ['reset', '/forgot-password', 'Reset password'],
] as const;

export function PublicAccess({ mode, children }: { mode: PublicAccessMode; children: ReactNode }) {
  const title = {
    login: 'Welcome to Kaizen',
    signup: 'Create your Kaizen account',
    reset: 'Reset your password',
  }[mode];
  const description = {
    login: 'Sign in to explore properties and manage your activity.',
    signup: 'Verify your phone and email to create your public account.',
    reset: 'Use your account email or registered phone to request an email reset code.',
  }[mode];

  return <div className="access-page">
    <div className="shell access-wrap">
      <Link href="/" className="access-back"><ArrowLeft size={16} aria-hidden="true" /> Back to Kaizen home</Link>
      <AccessLayout title={title} description={description}>
        <nav className="access-tabs" aria-label="Public account">
          {publicTabs.map(([id, url, label]) => (
            <Link key={id} href={url} aria-current={mode === id ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        {children}
      </AccessLayout>
    </div>
  </div>;
}

export function AccessLayout({ title, description, staff = false, children }: {
  title: string;
  description: string;
  staff?: boolean;
  children: ReactNode;
}) {
  const photo = demoPortfolio[0];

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

    <aside className="access-side">
      {staff ? <>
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
      </> : <>
        <div className="access-image">
          <Image src={photo.photo} alt="Doha Corniche and the West Bay skyline" fill unoptimized />
        </div>
        <p className="access-category">Qatar &amp; UAE</p>
        <h2>Find your next property</h2>
        <div className="access-side-list">
          <Link href="/properties"><MapPin size={18} aria-hidden="true" /> Explore properties <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <Link href="/add-property"><Building2 size={18} aria-hidden="true" /> Add &amp; manage property <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <Link href="/maintenance-provider"><Wrench size={18} aria-hidden="true" /> Be a maintenance provider <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
        <p className="access-credit"><a href={photo.source}>{photo.credit}</a> · <a href={photo.license}>License</a></p>
      </>}
    </aside>
  </div>;
}