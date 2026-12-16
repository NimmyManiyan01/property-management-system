'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { currentAccount, fields, messageOf, request, type Account, type Listing } from '@/lib/api';
import { SignInForm } from './auth';

export function Explorer() {
  const [account, setAccount] = useState<Account | null | undefined>();
  const [published, setPublished] = useState<Listing[]>([]);
  const [owned, setOwned] = useState<Listing[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const session = await currentAccount();
        if (session?.accountType !== 'PUBLIC') {
          if (active) setAccount(null);
          return;
        }
        const [listings, ownListings] = await Promise.all([
          request<Listing[]>('/explorer/properties'), request<Listing[]>('/owner/properties'),
        ]);
        if (active) {
          setAccount(session);
          setPublished(listings);
          setOwned(ownListings);
        }
      } catch (error) {
        if (active) setError(messageOf(error));
      }
    }

    load();
    return () => { active = false; };
  }, []);

  if (error) return <p className="notice error" role="alert">{error}</p>;
  if (account === undefined) return <p role="status">Loading properties…</p>;
  if (!account) return <div className="panel content-panel">
    <h2>Sign in to explore properties</h2>
    <Link href="/login" className="btn btn-primary">Sign in</Link>
  </div>;

  return <>
    <p className="helper">{account.email} · {account.roles.join(', ') || 'User'}</p>
    <ListingGroup title="Published properties" listings={published} empty="No properties have been listed yet." />
    <ListingGroup title="My properties" listings={owned} empty="You have no published properties yet." />
    <Link href="/add-property" className="btn btn-secondary">Add &amp; Manage Property</Link>
  </>;
}

function ListingGroup({ title, listings, empty }: { title: string; listings: Listing[]; empty: string }) {
  return <section className="listing-group">
    <h2>{title}</h2>
    {listings.length ? <div className="tile-grid">{listings.map((listing) => <article className="tile" key={listing.id}>
      <h3>{listing.title}</h3><p className="inline"><MapPin size={16} aria-hidden />{listing.city}</p>
    </article>)}</div> : <p className="helper">{empty}</p>}
  </section>;
}

const titles = { owner: 'Owner', agent: 'Property Agent', developer: 'Property Developer' };

export function PropertyEntry({ role }: { role: keyof typeof titles }) {
  const [session, setSession] = useState<Account | null | undefined>();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    currentAccount().then((account) => { if (active) setSession(account); })
      .catch((error) => { if (active) setError(messageOf(error)); });
    return () => { active = false; };
  }, []);

  if (error) return <p className="notice error" role="alert">{error}</p>;
  if (session === undefined) return <p role="status">Checking your sign-in…</p>;
  if (session?.accountType !== 'PUBLIC') return <dialog className="modal auth-dialog"
    ref={(node) => { if (node && !node.open) node.showModal(); }}
    aria-labelledby="property-signin-title"
    onCancel={(event) => { event.preventDefault(); location.assign('/add-property'); }}>
    <h2 id="property-signin-title">Sign in to continue as {titles[role]}</h2>
    <SignInForm onSuccess={() => location.reload()} />
    <p className="auth-links"><Link href="/add-property">Back to property options</Link></p>
  </dialog>;

  if (role === 'owner') return <PublishForm />;
  return <div className="panel content-panel"><h2>{titles[role]}</h2>
    <p>{role === 'agent'
      ? 'Agent onboarding and broker licence verification will be available when the Property Agent module opens.'
      : 'Developer onboarding and organization verification will be available when the Property Developer module opens.'}</p>
    <Link className="btn btn-secondary" href="/add-property">Back to property options</Link>
  </div>;
}

function PublishForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    try {
      await request<Listing>('/owner/properties', {
        method: 'POST', body: { title: fields(data, 'title').trim(), city: fields(data, 'city').trim() },
      });
      location.assign('/properties');
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return <form className="panel form content-panel" onSubmit={submit}>
    <label>Property title<input name="title" maxLength={120} required /></label>
    <label>City<input name="city" autoComplete="address-level2" maxLength={80} required /></label>
    {error && <p role="alert" className="notice error">{error}</p>}
    <button className="btn btn-primary" disabled={busy}>{busy ? 'Publishing…' : 'Publish property'}</button>
  </form>;
}
