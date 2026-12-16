'use client';

import { useEffect, useState } from 'react';
import { messageOf, request } from '@/lib/api';
import { base, pathWith, post, recordDate, type Market, type Module } from './model';

type Fact = { label: string; value: string; evidence: string };
type Report = { facts: Fact[]; gaps: string[]; reviewStep: string };
type Brief = {
  mode: 'LOCAL_MODEL' | 'RULE_BASED';
  text: string;
  evidence: string[];
  checkedAt: string;
};

export function StaffInsights({ module, market, language }: {
  module?: Module;
  market: Market | null;
  language: 'en' | 'ar';
}) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [report, setReport] = useState<Report>();
  const [draft, setDraft] = useState<{ month: string; language: string; value: Brief }>();
  const [observationError, setObservationError] = useState('');
  const [draftError, setDraftError] = useState('');
  const [busy, setBusy] = useState(false);
  const period = month + '-01';
  const t = (en: string, ar: string) => language === 'en' ? en : ar;

  // Load the evidence for the selected module, market, and month.
  useEffect(() => {
    let active = true;
    setObservationError('');
    setReport(undefined);

    request<Report>(pathWith(base + '/insights', { module, market, period }))
      .then(value => { if (active) setReport(value); })
      .catch(error => { if (active) setObservationError(messageOf(error)); });

    return () => { active = false; };
  }, [module, market, period]);

  async function generate() {
    setBusy(true);
    setDraft(undefined);
    setDraftError('');

    try {
      const value = await post<Brief>('/insights/brief', { module, market, period, language });
      setDraft({ month, language, value });
    } catch (error) {
      setDraftError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  const currentDraft = draft?.month === month && draft.language === language
    ? draft.value
    : undefined;

  return (
    <section className="ops-card workspace-section" aria-label={t('Workspace briefing', 'موجز مساحة العمل')}>
      <header className="ops-section-title">
        <h2>{module ? t('Module briefing', 'موجز الوحدة') : t('Company briefing', 'موجز الشركة')}</h2>
        <label className="ops-inline-label">
          {t('Reporting month', 'شهر التقرير')}
          <input type="month" value={month} min="2000-01" max="2100-12"
            onChange={event => { if (event.target.value) setMonth(event.target.value); }} />
        </label>
      </header>

      <p className="ops-hint">
        {t(
          'Queue and access counts reflect current records. The selected month applies to monthly metrics.',
          'تعكس أعداد الحالات والصلاحيات السجلات الحالية. يسري الشهر المحدد على المؤشرات الشهرية.',
        )}
      </p>

      {observationError && <p role="alert" className="notice error">{observationError}</p>}
      {!report && !observationError && <p role="status">{t('Loading evidence…', 'جار تحميل الأدلة…')}</p>}

      {report && (
        <>
          <dl className="ops-records">
            {report.facts.map(fact => (
              <div key={fact.label + '/' + fact.evidence}>
                <dt><strong>{fact.label}</strong></dt>
                <dd>{fact.value}</dd>
                <dd className="ops-hint">{fact.evidence}</dd>
              </div>
            ))}
          </dl>

          {report.gaps.length > 0 && (
            <ul className="ops-records">
              {report.gaps.map(gap => <li key={gap}>{gap}</li>)}
            </ul>
          )}
          <p>{report.reviewStep}</p>
        </>
      )}

      <button type="button" className="btn btn-primary" onClick={generate} disabled={busy || !report}>
        {busy
          ? t('Preparing briefing…', 'جار إعداد الموجز…')
          : t('Draft AI briefing', 'إعداد مسودة بالذكاء الاصطناعي')}
      </button>

      {draftError && <p role="alert" className="notice error">{draftError}</p>}
      {currentDraft && (
        <div className="ops-ai" role="status">
          <strong>{currentDraft.mode === 'LOCAL_MODEL'
            ? t('AI draft for review', 'مسودة للمراجعة')
            : t('Structured briefing', 'موجز منظم')}</strong>
          <p className="ops-prose" dir="auto">{currentDraft.text}</p>
          {currentDraft.evidence.length > 0 && (
            <ul className="ops-records">
              {currentDraft.evidence.map(source => <li key={source}>{source}</li>)}
            </ul>
          )}
          <p className="ops-hint">{t('Prepared', 'تم الإعداد')} · {recordDate(currentDraft.checkedAt)}</p>
        </div>
      )}
    </section>
  );
}