'use client';

import { useState, type FormEvent } from 'react';
import { fields, messageOf, request } from '@/lib/api';
import './company-admin.css';
import { OperationsWorkspace } from './operations/workspace';

const modules = {
  'property-advertising': {
    title: 'Property Advertising & AI Marketing Strategy',
    description: 'Property listings, campaign reviews, and AI-assisted marketing plans.',
  },
  'legal-compliance': {
    title: 'Legal & Compliance',
    description: 'Compliance cases, document reviews, and regulatory deadlines.',
  },
  'finance-profitability': {
    title: 'Financials, Profitability & AI Business Intelligence',
    description: 'Financial performance, property profitability, and AI-assisted analysis.',
  },
  'crm-entitlement': {
    title: 'CRM Entitlement',
    description: 'Review and manage access to CRM features for owners and property agents.',
  },
  'software-operations': {
    title: 'Software Health, Company Management & Integration Hub',
    description: 'Application and database health, company operations, and integration management.',
  },
  'customer-care': {
    title: 'Customer Care',
    description: 'Customer support, enquiries, complaints, and escalations.',
  },
} as const;

type Module = keyof typeof modules;
type Invitation = { token: string; expiresAt: string };
type RoleEvent = {
  actorEmail: string;
  subjectEmail: string;
  action: string;
  module: Module | null;
  occurredAt: string;
};

const endpoint = '/staff/workspace';

// The private staff screen mounts the operations workspace after sign-in.
export function CompanyAdmin({ email, onSignOut, signingOut }: {
  email: string;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  return (
    <OperationsWorkspace
      email={email}
      onSignOut={onSignOut}
      signingOut={signingOut}
      staffAssignments={<StaffAssignments />}
    />
  );
}

function StaffAssignments() {
  const [operation, setOperation] = useState('invite');
  const [invitation, setInvitation] = useState<Invitation>();
  const [audit, setAudit] = useState<RoleEvent[]>();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = fields(data, 'email');
    const module = fields(data, 'module');

    setBusy(true);
    setInvitation(undefined);
    setStatus('');
    setError('');
    setAudit(undefined);

    try {
      if (operation === 'invite') {
        setInvitation(await request<Invitation>(endpoint + '/invitations', {
          method: 'POST',
          body: { email, module, market: fields(data, 'market') || null },
        }));
      } else {
        const revoking = operation === 'revoke';
        await request(endpoint + (revoking ? '/revocations' : '/assignments'), {
          method: 'POST',
          body: revoking ? { email } : { email, module },
        });
        setStatus(revoking ? 'Staff module access revoked.' : 'Staff module assignment saved.');
      }
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  async function loadAudit() {
    setBusy(true);
    setError('');

    try {
      setAudit(await request<RoleEvent[]>(endpoint + '/audit'));
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="workspace-section">
      <h2>Staff assignments</h2>
      <form className="form" onSubmit={submit}>
        <label>
          Action
          <select name="operation" value={operation} onChange={event => setOperation(event.target.value)}>
            <option value="invite">Invite a specialist</option>
            <option value="assign">Change an existing assignment</option>
            <option value="revoke">Revoke an existing assignment</option>
          </select>
        </label>

        <label>Staff email<input name="email" type="email" maxLength={254} required /></label>

        {operation !== 'revoke' && (
          <label>
            Module
            <select name="module">
              {Object.entries(modules).map(([code, module]) => (
                <option key={code} value={code}>{module.title}</option>
              ))}
            </select>
          </label>
        )}

        {operation === 'invite' && (
          <label>
            Market scope
            <select name="market">
              <option value="">Qatar and Dubai</option>
              <option value="QATAR">Qatar only</option>
              <option value="DUBAI">Dubai only</option>
            </select>
          </label>
        )}

        <button className="btn btn-primary" disabled={busy}>Apply</button>
      </form>

      {invitation && (
        <label className="workspace-invitation">
          Copy this invitation for the staff member
          <input value={invitation.token} readOnly onFocus={event => event.currentTarget.select()} />
          <span className="helper">Expires {new Date(invitation.expiresAt).toLocaleString()}.</span>
        </label>
      )}

      {status && <p className="notice success" role="status">{status}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}

      <button type="button" className="btn btn-secondary staff-back" onClick={loadAudit} disabled={busy}>
        View role audit
      </button>

      {audit && (audit.length === 0 ? <p>No role events recorded.</p> : (
        <ul className="workspace-audit">
          {audit.map((event, index) => (
            <li key={index}>
              {new Date(event.occurredAt).toLocaleString()} · {event.actorEmail} · {event.action} · {event.subjectEmail}
              {event.module && ' · ' + modules[event.module].title}
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}