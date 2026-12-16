'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { fields, messageOf, request } from '@/lib/api';
import { ComplianceEvidence } from './tools';
import {
  base, isoDate, label, moduleCodes, modules, pathWith, post, recordDate,
  type CaseDetail, type Market, type Module, type QueueRow,
} from './model';

type Page = { items: QueueRow[]; nextBefore: number | null };
type Brief = {
  mode: 'LOCAL_MODEL' | 'RULE_BASED';
  text: string;
  evidence: string[];
  checkedAt: string;
};

const states = ['OPEN', 'IN_REVIEW', 'WAITING', 'APPROVED', 'REJECTED', 'RESOLVED'];

const nextStates: Record<string, string[]> = {
  OPEN: ['IN_REVIEW', 'WAITING'],
  IN_REVIEW: ['WAITING', 'APPROVED', 'REJECTED', 'RESOLVED'],
  WAITING: ['IN_REVIEW', 'RESOLVED'],
  APPROVED: ['RESOLVED', 'IN_REVIEW'],
  REJECTED: ['IN_REVIEW'],
  RESOLVED: ['IN_REVIEW'],
};

export function Queue({ module, market, initialCase, language }: {
  module: Module;
  market: Market | null;
  initialCase: number | null;
  language: 'en' | 'ar';
}) {
  const [page, setPage] = useState<Page>();
  const [state, setState] = useState('');
  const [before, setBefore] = useState<number | null>(null);
  const [id, setId] = useState(initialCase);
  const [detail, setDetail] = useState<CaseDetail>();
  const [creating, setCreating] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Load one page of the queue within the selected module and market.
  useEffect(() => {
    let active = true;

    request<Page>(pathWith(base + '/queues/' + module, { market, status: state, before }))
      .then(result => { if (active) setPage(result); })
      .catch(failure => { if (active) setError(messageOf(failure)); });

    return () => { active = false; };
  }, [module, market, state, before, refresh]);

  useEffect(() => {
    if (id === null) return;
    let active = true;

    request<CaseDetail>(base + '/queues/' + module + '/' + id)
      .then(result => { if (active) setDetail(result); })
      .catch(failure => { if (active) setError(messageOf(failure)); });

    return () => { active = false; };
  }, [id, module, refresh]);

  function select(nextId: number) {
    setDetail(undefined);
    setError('');
    setStatusMessage('');
    setId(nextId);
    setRefresh(value => value + 1);
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = new FormData(event.currentTarget);
    setBusy(true);
    setError('');

    try {
      const row = await post<QueueRow>('/queues/' + module, {
        market: fields(input, 'market'),
        kind: fields(input, 'kind'),
        title: fields(input, 'title'),
        detail: fields(input, 'detail'),
        priority: fields(input, 'priority'),
        dueAt: isoDate(input.get('dueAt')),
        propertyId: fields(input, 'propertyId') ? Number(fields(input, 'propertyId')) : null,
      });
      setCreating(false);
      setBefore(null);
      select(row.id);
      setStatusMessage('Case created.');
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail) return;
    const data = new FormData(event.currentTarget);
    const action = fields(data, 'action');
    setBusy(true);
    setError('');
    setStatusMessage('');

    try {
      // The backend uses the case version to detect updates from stale screens.
      if (action === 'PUBLISHED' || action === 'PAUSED') {
        await post('/advertising/publication', {
          caseId: detail.item.id,
          version: detail.item.version,
          state: action,
          note: fields(data, 'note'),
        });
      } else {
        const updated = await post<CaseDetail>('/queues/' + module + '/' + detail.item.id + '/actions', {
          version: detail.item.version,
          action,
          note: fields(data, 'note'),
          status: fields(data, 'status') || null,
          targetModule: fields(data, 'targetModule') || null,
          targetKind: fields(data, 'targetKind') || null,
        });
        setDetail(updated);
      }
      setStatusMessage('Case updated.');
      setRefresh(value => value + 1);
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <header className="ops-section-title">
        <h2>Work queue</h2>
        <button type="button" className="btn btn-primary" onClick={() => setCreating(!creating)}>
          {creating ? 'Close new case form' : 'New case'}
        </button>
      </header>
      {error && <p className="notice error" role="alert">{error}</p>}
      {statusMessage && <p className="notice success" role="status">{statusMessage}</p>}

      {creating && (
        <form className="ops-form" onSubmit={create}>
          <label>
            Market
            <select name="market" defaultValue={market ?? 'QATAR'}>
              {(!market || market === 'QATAR') && <option>QATAR</option>}
              {(!market || market === 'DUBAI') && <option>DUBAI</option>}
            </select>
          </label>
          <label>
            Case type
            <select name="kind">
              {modules[module].kinds.map(kind => <option key={kind} value={kind}>{label(kind)}</option>)}
            </select>
          </label>
          <label>Title<input name="title" maxLength={160} required /></label>
          <label>
            Priority
            <select name="priority" defaultValue="NORMAL">
              {['LOW', 'NORMAL', 'HIGH', 'URGENT'].map(item => <option key={item} value={item}>{label(item)}</option>)}
            </select>
          </label>
          <label>Existing map property ID<input name="propertyId" type="number" min="1" /></label>
          <label>Due date and time<input name="dueAt" type="datetime-local" /></label>
          <label className="ops-wide">Case details<textarea name="detail" rows={3} maxLength={3000} required /></label>
          <button className="btn btn-primary" disabled={busy}>Create case</button>
        </form>
      )}

      <label className="ops-inline-label">
        Filter by state
        <select value={state} onChange={event => {
          setState(event.target.value);
          setBefore(null);
          setPage(undefined);
        }}>
          <option value="">All states</option>
          {states.map(item => <option key={item} value={item}>{label(item)}</option>)}
        </select>
      </label>

      <div className="ops-case-grid">
        <div>
          {!page ? <p role="status">Loading queue…</p> : page.items.length === 0
            ? <p>No cases match these filters.</p>
            : (
              <ul className="ops-records">
                {page.items.map(row => (
                  <li key={row.id}>
                    <button className="ops-text-link" aria-pressed={id === row.id}
                      onClick={() => select(row.id)} type="button">
                      #{row.id} {row.title}
                    </button>
                    <p>{row.market} · {label(row.status)} · {label(row.priority)} priority</p>
                    <p>{row.dueAt ? 'Due ' + recordDate(row.dueAt) : 'No due date'}</p>
                  </li>
                ))}
              </ul>
            )}
          <div className="ops-actions">
            {before && <button className="btn btn-secondary" onClick={() => setBefore(null)}>Newest cases</button>}
            {page?.nextBefore && (
              <button className="btn btn-secondary" onClick={() => setBefore(page.nextBefore)}>Older cases</button>
            )}
          </div>
        </div>

        {id !== null && !detail && !error && <p role="status">Loading case…</p>}
        {detail && (
          <CasePanel key={detail.item.id} detail={detail} language={language} update={update} busy={busy}
            refresh={() => setRefresh(value => value + 1)} />
        )}
      </div>
    </section>
  );
}

function CasePanel({ detail, update, busy, language, refresh }: {
  detail: CaseDetail;
  update: (event: FormEvent<HTMLFormElement>) => void;
  busy: boolean;
  language: 'en' | 'ar';
  refresh: () => void;
}) {
  const [action, setAction] = useState('NOTE');
  const [target, setTarget] = useState<Module>();
  const [brief, setBrief] = useState<Brief>();
  const [briefBusy, setBriefBusy] = useState(false);
  const [briefError, setBriefError] = useState('');
  const { item } = detail;

  async function assistant() {
    setBriefBusy(true);
    setBriefError('');
    try {
      setBrief(await post<Brief>('/assistant', { module: item.module, caseId: item.id, language }));
    } catch (failure) {
      setBriefError(messageOf(failure));
    } finally {
      setBriefBusy(false);
    }
  }

  return (
    <article className="ops-card ops-case">
      <h3>#{item.id} {item.title}</h3>
      <p>{item.market} · {label(item.kind)} · {label(item.status)} · {label(item.priority)}</p>
      <p className="ops-prose">{item.detail}</p>
      {item.propertyId && <p>Property #{item.propertyId}</p>}
      {item.parentCaseId && <p>Received from case #{item.parentCaseId}</p>}
      <p>Assigned staff ID: {item.assigneeId ?? 'Unassigned'}</p>

      <form className="ops-form" onSubmit={update} key={item.version}>
        <label>
          Action
          <select name="action" value={action} onChange={event => setAction(event.target.value)}>
            <option value="NOTE">Add internal note</option>
            <option value="CLAIM">Claim case</option>
            <option value="RELEASE">Release case</option>
            <option value="STATUS">Change status</option>
            <option value="HANDOFF">Send to another module</option>
            {item.module === 'property-advertising' && item.kind === 'LISTING_REVIEW' && item.propertyId && (
              <>
                {item.status === 'APPROVED' && <option value="PUBLISHED">Publish listing</option>}
                <option value="PAUSED">Pause listing</option>
              </>
            )}
          </select>
        </label>

        {action === 'STATUS' && (
          <label>
            Next status
            <select name="status" required>
              {nextStates[item.status].map(value => <option key={value} value={value}>{label(value)}</option>)}
            </select>
          </label>
        )}

        {action === 'HANDOFF' && (
          <>
            <label>
              Destination module
              <select name="targetModule" value={target ?? ''} required
                onChange={event => setTarget(event.target.value ? event.target.value as Module : undefined)}>
                <option value="">Choose module</option>
                {moduleCodes.filter(code => code !== item.module).map(code => (
                  <option key={code} value={code}>{modules[code].title}</option>
                ))}
              </select>
            </label>
            {target && (
              <label>
                Destination case type
                <select name="targetKind" required>
                  {modules[target].kinds.map(value => <option key={value} value={value}>{label(value)}</option>)}
                </select>
              </label>
            )}
          </>
        )}

        <label className="ops-wide">
          {action === 'HANDOFF' ? 'Summary shared with destination team' : 'Internal note or reason'}
          <textarea rows={3} name="note" maxLength={1800} required />
        </label>
        <button className="btn btn-primary" disabled={busy}>Apply action</button>
      </form>

      <button className="btn btn-secondary" type="button" onClick={assistant} disabled={briefBusy}>
        {briefBusy ? 'Preparing briefing…' : 'Draft case briefing'}
      </button>
      {briefError && <p role="alert" className="notice error">{briefError}</p>}
      {brief && (
        <div className="ops-ai" role="status">
          <strong>{brief.mode === 'LOCAL_MODEL' ? 'AI draft for staff review' : 'Structured briefing'}</strong>
          <p dir={language === 'ar' ? 'rtl' : 'ltr'} className="ops-prose">{brief.text}</p>
          <p>Evidence · {brief.evidence.join(' · ')}</p>
        </div>
      )}

      {item.module === 'legal-compliance' && (
        <ComplianceEvidence caseId={item.id} market={item.market} version={item.version}
          editable={!['APPROVED', 'REJECTED', 'RESOLVED'].includes(item.status)} onSaved={refresh} />
      )}

      <h4>Case history</h4>
      <ul className="ops-records">
        {detail.events.map(event => (
          <li key={event.id}>
            <strong>{label(event.action)} · {recordDate(event.occurredAt)}</strong>
            <p className="ops-prose">{event.note}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}