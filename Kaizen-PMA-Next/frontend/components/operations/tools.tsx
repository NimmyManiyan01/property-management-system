'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { fields, messageOf, request } from '@/lib/api';
import { base, isoDate, label, pathWith, post, recordDate, type Market, type StaffRow } from './model';

type FinanceSummary = {
  currency: string;
  records: number;
  billed: number;
  collected: number;
  operatingIncome: number;
  expenses: number;
  netOperatingIncome: number;
};

type FinanceProperty = Omit<FinanceSummary, 'records'> & {
  propertyId: number;
  title: string;
  source: string;
};

type Finance = { totals: FinanceSummary[]; properties: FinanceProperty[] };
type Health = { application: string; database: string; checkedAt: string };
type Connector = {
  code: string;
  market: Market;
  displayName: string;
  status: string;
  checkedAt: string;
  note: string;
};

type Entitlement = {
  propertyId: number;
  email: string;
  packageCode: string;
  expiresAt: string | null;
  active: boolean;
};

type Audit = {
  id: number;
  actorEmail: string;
  module: string;
  market: Market | null;
  event: string;
  reference: string;
  createdAt: string;
};

type Evidence = {
  id: number;
  requirement: string;
  checklistVersion: string;
  evidenceReference: string;
  expiresOn: string | null;
  decision: string;
  recordedAt: string;
};

type Campaign = {
  propertyId: number;
  market: Market;
  day: string;
  channel: string;
  impressions: number;
  enquiries: number;
  viewings: number;
  leases: number;
  sourceRef: string;
};

type Checklist = {
  id: number;
  market: Market;
  version: string;
  effectiveOn: string;
  sourceRef: string;
  requirements: string[];
};

// Load module data through the gateway and refresh it after a save.
function useData<T>(url: string) {
  const [result, setResult] = useState<T>();
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    request<T>(url)
      .then(value => {
        if (active) {
          setResult(value);
          setLoadError('');
        }
      })
      .catch(error => {
        if (active) {
          setResult(undefined);
          setLoadError(messageOf(error));
        }
      });

    return () => {
      active = false;
    };
  }, [url, revision]);

  return { result, loadError, reload: () => setRevision(value => value + 1) };
}

function SaveForm({ children, submit, text = 'Save' }: {
  children: ReactNode;
  submit: (data: FormData) => Promise<unknown>;
  text?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setConfirmed(false);

    try {
      await submit(new FormData(event.currentTarget));
      setConfirmed(true);
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ops-form" onSubmit={send}>
      {children}
      <div className="ops-wide">
        <button className="btn btn-primary" disabled={busy}>{text}</button>
      </div>
      {confirmed && <p className="notice success ops-wide" role="status">Saved.</p>}
      {error && <p className="notice error ops-wide" role="alert">{error}</p>}
    </form>
  );
}

function MarketField({ market }: { market: Market | null }) {
  return (
    <label>
      Market
      <select name="market" defaultValue={market ?? 'QATAR'}>
        {market !== 'DUBAI' && <option>QATAR</option>}
        {market !== 'QATAR' && <option>DUBAI</option>}
      </select>
    </label>
  );
}

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);

export function FinanceTools({ market }: { market: Market | null }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const period = month + '-01';
  const data = useData<Finance>(pathWith(base + '/finance', { market, period }));
  const fieldsForAmounts = {
    billed: 'Rent billed',
    collected: 'Cash collected',
    operatingIncome: 'Operating income',
    expenses: 'Operating expenses',
  };

  return (
    <section>
      <h2>Monthly profitability</h2>
      <label className="ops-inline-label">
        Reporting month
        <input type="month" value={month}
          onChange={event => { if (event.target.value) setMonth(event.target.value); }} />
      </label>
      <p className="ops-hint">
        NOI is reported operating income minus operating expenses. Currency totals are shown separately.
      </p>
      {data.loadError && <p className="notice error" role="alert">{data.loadError}</p>}
      {data.result?.totals.length === 0 && <p>No financial snapshots for this period.</p>}

      <div className="ops-metrics">
        {data.result?.totals.map(total => (
          <article className="ops-card" key={total.currency}>
            <h3>{total.currency}</h3>
            <dl>
              <dt>Billed</dt><dd>{money(total.billed, total.currency)}</dd>
              <dt>Collected</dt><dd>{money(total.collected, total.currency)}</dd>
              <dt>Expenses</dt><dd>{money(total.expenses, total.currency)}</dd>
              <dt>NOI</dt><dd>{money(total.netOperatingIncome, total.currency)}</dd>
            </dl>
          </article>
        ))}
      </div>

      {data.result && data.result.properties.length > 0 && (
        <div className="ops-table-wrap">
          <table>
            <caption>Property snapshots and source records</caption>
            <thead>
              <tr><th>Property</th><th>Currency</th><th>NOI</th><th>Source reference</th></tr>
            </thead>
            <tbody>
              {data.result.properties.map(row => (
                <tr key={row.propertyId}>
                  <td>{row.title}</td><td>{row.currency}</td>
                  <td>{money(row.netOperatingIncome, row.currency)}</td><td>{row.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>Record a property snapshot</h3>
      <SaveForm submit={async input => {
        await post('/finance', {
          propertyId: Number(fields(input, 'propertyId')),
          market: fields(input, 'market'),
          period,
          source: fields(input, 'source'),
          ...Object.fromEntries(Object.keys(fieldsForAmounts).map(key => [key, fields(input, key)])),
        });
        data.reload();
      }}>
        <MarketField market={market} />
        <label>Map property ID<input type="number" name="propertyId" min="1" required /></label>
        {Object.entries(fieldsForAmounts).map(([key, title]) => (
          <label key={key}>{title}<input name={key} type="number" min="0" step=".01" required /></label>
        ))}
        <label className="ops-wide">Source reference<input name="source" maxLength={250} required /></label>
      </SaveForm>
    </section>
  );
}

export function CrmTools({ market }: { market: Market | null }) {
  const { result, loadError, reload } = useData<Entitlement[]>(pathWith(base + '/entitlements', { market }));
  const [action, setAction] = useState('CORE');

  return (
    <section>
      <h2>CRM access grants</h2>
      {loadError && <p className="notice error" role="alert">{loadError}</p>}
      {result?.length === 0 && <p>No CRM grants in this scope.</p>}

      {result && result.length > 0 && (
        <div className="ops-table-wrap">
          <table>
            <caption>Recently updated grants</caption>
            <thead>
              <tr><th>Property</th><th>Recipient</th><th>Package</th><th>Expiry</th><th>Status</th></tr>
            </thead>
            <tbody>
              {result.map(row => (
                <tr key={row.propertyId + '/' + row.email}>
                  <td>#{row.propertyId}</td><td>{row.email}</td><td>{row.packageCode}</td>
                  <td>{recordDate(row.expiresAt)}</td><td>{row.active ? 'Active' : 'Expired'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <SaveForm text={action === 'REVOKE' ? 'Revoke CRM access' : 'Apply CRM package'} submit={async input => {
        await post('/entitlements', {
          market: fields(input, 'market'),
          propertyId: Number(fields(input, 'propertyId')),
          email: fields(input, 'email'),
          packageCode: action,
          expiresAt: isoDate(input.get('expiresAt')),
        });
        reload();
      }}>
        <MarketField market={market} />
        <label>Map property ID<input name="propertyId" type="number" min="1" required /></label>
        <label>Recipient email<input name="email" type="email" maxLength={254} required /></label>
        <label>
          Action
          <select value={action} onChange={event => setAction(event.target.value)}>
            <option value="CORE">Grant Core</option>
            <option value="PRO">Grant Pro</option>
            <option value="REVOKE">Revoke</option>
          </select>
        </label>
        {action !== 'REVOKE' && <label>Expiry<input name="expiresAt" type="datetime-local" /></label>}
      </SaveForm>
    </section>
  );
}

export function SoftwareTools({ market }: { market: Market | null }) {
  const data = useData<Connector[]>(pathWith(base + '/integrations', { market }));
  const [health, setHealth] = useState<Health>();
  const [error, setError] = useState('');

  async function check() {
    setError('');
    try {
      setHealth(await request<Health>('/staff/workspace/health'));
    } catch (failure) {
      setError(messageOf(failure));
    }
  }

  return (
    <section>
      <h2>Health and integrations</h2>
      <button className="btn btn-secondary" type="button" onClick={check}>
        Check application and database
      </button>
      {health && <p role="status">Application {health.application} · Database {health.database} · {recordDate(health.checkedAt)}</p>}
      {(data.loadError || error) && <p className="notice error" role="alert">{data.loadError || error}</p>}
      {data.result?.length === 0 && <p>No integration status reports in this scope.</p>}

      <div className="ops-metrics">
        {data.result?.map(row => (
          <article className="ops-card" key={row.code}>
            <h3>{row.displayName}</h3>
            <p>{row.market} · {label(row.status)}</p>
            <p>Last checked {recordDate(row.checkedAt)}</p>
            <p>{row.note}</p>
          </article>
        ))}
      </div>

      <h3>Record an integration check</h3>
      <SaveForm submit={async input => {
        await post('/integrations', Object.fromEntries(input));
        data.reload();
      }}>
        <MarketField market={market} />
        <label>Unique code<input name="code" required pattern="[a-z0-9-]{2,60}" placeholder="qa-payment-gateway" /></label>
        <label>Display name<input name="displayName" maxLength={120} required /></label>
        <label>
          Status
          <select name="status">
            <option>HEALTHY</option><option>DEGRADED</option><option>FAILED</option><option>UNKNOWN</option>
          </select>
        </label>
        <label className="ops-wide">Summary<input name="note" maxLength={250} required /></label>
      </SaveForm>
    </section>
  );
}

export function StaffTools({ children }: { children: ReactNode }) {
  const [revision, setRevision] = useState(0);
  const directory = useData<StaffRow[]>(pathWith(base + '/staff', { revision }));
  const audit = useData<Audit[]>(pathWith(base + '/audit', { revision }));
  const refresh = () => setRevision(value => value + 1);

  return (
    <>
      {children}
      <section className="workspace-section">
        <header className="ops-section-title">
          <h2>Staff directory</h2>
          <button type="button" className="btn btn-secondary" onClick={refresh}>Refresh directory</button>
        </header>
        {directory.loadError && <p role="alert" className="notice error">{directory.loadError}</p>}
        {directory.result && (
          <div className="ops-table-wrap">
            <table>
              <caption>Recent and active staff assignments</caption>
              <thead><tr><th>Email</th><th>Access</th><th>Market</th><th>Status</th></tr></thead>
              <tbody>
                {directory.result.map(row => (
                  <tr key={row.email + '/' + row.status}>
                    <td>{row.email}</td><td>{row.allAccess ? 'Company Administrator' : row.module ?? '—'}</td>
                    <td>{row.market ?? 'All'}</td><td>{label(row.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <details>
          <summary>Set a specialist’s market scope</summary>
          <SaveForm submit={async input => {
            await post('/staff/market', {
              email: fields(input, 'email'),
              market: fields(input, 'market') || null,
            });
            refresh();
          }}>
            <label>Staff email<input name="email" type="email" required /></label>
            <label>
              Market
              <select name="market"><option value="">Qatar and Dubai</option><option>QATAR</option><option>DUBAI</option></select>
            </label>
          </SaveForm>
        </details>

        <details>
          <summary>Cancel a pending invitation</summary>
          <SaveForm text="Cancel invitation" submit={async input => {
            await post('/staff/cancel-invitation', { email: fields(input, 'email') });
            refresh();
          }}>
            <label>Invited email<input name="email" type="email" required /></label>
          </SaveForm>
        </details>

        <details>
          <summary>Operations audit</summary>
          {audit.loadError && <p role="alert" className="notice error">{audit.loadError}</p>}
          <ul className="ops-records">
            {audit.result?.map(row => (
              <li key={row.id}>
                {recordDate(row.createdAt)} · {row.actorEmail} · {label(row.event)} · {row.reference}
              </li>
            ))}
          </ul>
        </details>
      </section>
    </>
  );
}

export function ComplianceEvidence({ caseId, market, version, editable, onSaved }: {
  caseId: number;
  market: Market;
  version: number;
  editable: boolean;
  onSaved: () => void;
}) {
  const suffix = '/compliance/' + caseId + '/evidence';
  const checklistPath = '/compliance/' + caseId + '/checklist';
  const data = useData<Evidence[]>(base + suffix);
  const catalog = useData<Checklist[]>(pathWith(base + '/compliance/checklists', { market }));
  const assignment = useData<{ checklistId: number | null }>(base + checklistPath);
  const selected = catalog.result?.find(row => row.id === assignment.result?.checklistId);
  const eligible = catalog.result?.filter(row => row.effectiveOn <= new Date().toISOString().slice(0, 10)) ?? [];

  return (
    <section className="workspace-section">
      <h3>Checklist evidence</h3>
      {(assignment.loadError || catalog.loadError) && (
        <p className="notice error" role="alert">{assignment.loadError || catalog.loadError}</p>
      )}
      {selected && <p>Assigned checklist · {selected.version} · {selected.sourceRef}</p>}
      {selected && <ul>{selected.requirements.map(requirement => <li key={requirement}>{requirement}</li>)}</ul>}

      {editable && eligible.length > 0 && (
        <SaveForm text="Assign checklist version" submit={async input => {
          await post(checklistPath, { checklistId: Number(fields(input, 'checklistId')), version });
          assignment.reload();
          onSaved();
        }}>
          <label>
            Effective checklist for {market}
            <select name="checklistId" required>
              <option value="">Choose a version</option>
              {eligible.map(row => <option value={row.id} key={row.id}>{row.version}</option>)}
            </select>
          </label>
        </SaveForm>
      )}

      {data.loadError && <p className="notice error" role="alert">{data.loadError}</p>}
      {data.result?.length === 0 && <p>Add reviewed evidence before approving this case.</p>}
      <ul className="ops-records">
        {data.result?.map(row => (
          <li key={row.id}>
            <strong>{row.requirement} · {label(row.decision)}</strong>
            <p>Checklist {row.checklistVersion} · {row.evidenceReference}</p>
            {row.expiresOn && <p>Expires {row.expiresOn}</p>}
          </li>
        ))}
      </ul>

      {editable && (
        <SaveForm text="Record evidence decision" submit={async input => {
          await post(suffix, { ...Object.fromEntries(input), expiresOn: fields(input, 'expiresOn') || null });
          data.reload();
          onSaved();
        }}>
          {selected ? (
            <>
              <label>
                Requirement
                <select name="requirement" required>
                  {selected.requirements.map(value => <option key={value}>{value}</option>)}
                </select>
              </label>
              <input type="hidden" name="checklistVersion" value={selected.version} />
            </>
          ) : (
            <>
              <label>Requirement<input name="requirement" maxLength={150} required /></label>
              <label>Checklist version<input name="checklistVersion" maxLength={40} required /></label>
            </>
          )}
          <label>Document or evidence reference<input name="evidenceReference" maxLength={250} required /></label>
          <label>Expiry date<input name="expiresOn" type="date" /></label>
          <label>
            Decision
            <select name="decision">
              <option value="NEEDS_CHANGES">Needs changes</option>
              <option value="ACCEPTED">Accepted</option>
            </select>
          </label>
        </SaveForm>
      )}
    </section>
  );
}

export function AdvertisingTools({ market }: { market: Market | null }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const data = useData<Campaign[]>(pathWith(base + '/advertising/campaigns', { market, period: month + '-01' }));

  return (
    <section>
      <h2>Campaign performance</h2>
      <label className="ops-inline-label">
        Reporting month
        <input type="month" value={month}
          onChange={event => { if (event.target.value) setMonth(event.target.value); }} />
      </label>
      {data.loadError && <p className="notice error" role="alert">{data.loadError}</p>}
      {data.result?.length === 0 && <p>No source-tagged campaign metrics for this scope.</p>}

      {data.result && data.result.length > 0 && (
        <div className="ops-table-wrap">
          <table>
            <caption>Most recent campaign cohort records in the selected month</caption>
            <thead>
              <tr>
                <th>Day</th><th>Property</th><th>Channel</th><th>Impressions</th>
                <th>Enquiries</th><th>Viewings</th><th>Leases</th><th>Source</th>
              </tr>
            </thead>
            <tbody>
              {data.result.map(row => (
                <tr key={row.propertyId + '/' + row.day + '/' + row.channel}>
                  <td>{row.day}</td><td>#{row.propertyId} · {row.market}</td><td>{row.channel}</td>
                  <td>{row.impressions}</td><td>{row.enquiries}</td><td>{row.viewings}</td>
                  <td>{row.leases}</td><td>{row.sourceRef}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>Record campaign metrics</h3>
      <p className="ops-hint">Use the same cohort for all four counts. Saving the same property, day and channel replaces that cohort.</p>
      <SaveForm submit={async input => {
        const numbers = ['propertyId', 'impressions', 'enquiries', 'viewings', 'leases'];
        const values = Object.fromEntries(input);
        numbers.forEach(name => { delete values[name]; });

        await post('/advertising/campaigns', {
          ...values,
          ...Object.fromEntries(numbers.map(name => [name, Number(fields(input, name))])),
        });
        setMonth(fields(input, 'day').slice(0, 7));
        data.reload();
      }}>
        <MarketField market={market} />
        <label>Property ID<input type="number" name="propertyId" min="1" required /></label>
        <label>Cohort date<input type="date" name="day" required /></label>
        <label>Channel<input name="channel" pattern="[a-z0-9-]{2,40}" required placeholder="property-portal" /></label>
        {['impressions', 'enquiries', 'viewings', 'leases'].map(name => (
          <label key={name}>{label(name)}<input name={name} type="number" min="0" step="1" required /></label>
        ))}
        <label className="ops-wide">Report reference<input name="sourceRef" maxLength={160} required /></label>
      </SaveForm>
    </section>
  );
}

export function ChecklistLibrary({ market }: { market: Market | null }) {
  const data = useData<Checklist[]>(pathWith(base + '/compliance/checklists', { market }));

  return (
    <section>
      <h2>Jurisdiction checklist versions</h2>
      <p>Record requirements approved by your compliance team. Create a new version when rules change.</p>
      {data.loadError && <p className="notice error" role="alert">{data.loadError}</p>}
      {data.result?.length === 0 && <p>No checklist versions in this scope.</p>}
      {data.result?.map(row => (
        <details key={row.id}>
          <summary>{row.market} · {row.version} · effective {row.effectiveOn}</summary>
          <p>Reviewed reference: {row.sourceRef}</p>
          <ul>{row.requirements.map(value => <li key={value}>{value}</li>)}</ul>
        </details>
      ))}

      <SaveForm text="Create checklist version" submit={async input => {
        await post('/compliance/checklists', {
          market: fields(input, 'market'),
          version: fields(input, 'version'),
          effectiveOn: fields(input, 'effectiveOn'),
          sourceRef: fields(input, 'sourceRef'),
          requirements: fields(input, 'requirements').split(/\r?\n/).map(line => line.trim()).filter(Boolean),
        });
        data.reload();
      }}>
        <MarketField market={market} />
        <label>Version<input name="version" maxLength={40} placeholder="2026-12-approved" required /></label>
        <label>Effective date<input name="effectiveOn" type="date" required /></label>
        <label>Reviewed source reference<input name="sourceRef" maxLength={250} required /></label>
        <label className="ops-wide">
          Requirements, one per line
          <textarea name="requirements" maxLength={6040} rows={5} required />
        </label>
      </SaveForm>
    </section>
  );
}