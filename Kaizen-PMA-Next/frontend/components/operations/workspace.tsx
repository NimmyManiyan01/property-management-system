'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  BadgeCheck,
  ClipboardList,
  Headset,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Scale,
  UsersRound,
  Wallet,
} from 'lucide-react';

import { messageOf, request } from '@/lib/api';
import { Explorer } from './explorer';
import { Queue } from './queue';
import {
  AdvertisingTools,
  ChecklistLibrary,
  CrmTools,
  FinanceTools,
  SoftwareTools,
  StaffTools,
} from './tools';
import { StaffInsights } from './insights';
import {
  base,
  label,
  modules,
  pathWith,
  recordDate,
  type Market,
  type Module,
  type Overview,
  type QueueRow,
} from './model';

import './workspace.css';

type Screen = 'overview' | 'explorer' | 'staff' | Module;

const moduleIcons = {
  'property-advertising': Megaphone,
  'legal-compliance': Scale,
  'finance-profitability': Wallet,
  'crm-entitlement': UsersRound,
  'software-operations': Activity,
  'customer-care': Headset,
} satisfies Record<Module, typeof Activity>;

type Props = {
  email: string;
  onSignOut: () => void;
  signingOut: boolean;
  staffAssignments: ReactNode;
  propertyExplorer?: ReactNode;
};

export function OperationsWorkspace({
  email,
  onSignOut,
  signingOut,
  staffAssignments,
  propertyExplorer,
}: Props) {
  const [market, setMarket] = useState<Market | null>(null);
  const [overview, setOverview] = useState<Overview>();
  const [screen, setScreen] = useState<Screen>('overview');
  const [section, setSection] = useState('queue');
  const [caseId, setCaseId] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);
  const [language, setLanguage] = useState<'en' | 'ar'>('en');
  const initialised = useRef(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    request<Overview>(pathWith(base + '/overview', { market }))
      .then(data => {
        if (!active) return;

        setOverview(data);
        setError('');

        // Open a specialist's assigned module only on the initial load.
        if (!initialised.current) {
          if (!data.scope.allAccess && data.scope.modules.length === 1) {
            setScreen(data.scope.modules[0]);
          }

          initialised.current = true;
        }
      })
      .catch(failure => {
        if (active) setError(messageOf(failure));
      });

    // Ignore responses from an earlier market or screen.
    return () => {
      active = false;
    };
  }, [market, revision]);

  function navigate(next: Screen, nextCase: number | null = null) {
    setScreen(next);
    setSection('queue');
    setCaseId(nextCase);
    setRevision(value => value + 1);
  }

  const scope = overview?.scope;
  const visibleMarket = scope?.market ?? market;
  const module = scope?.modules.find(code => code === screen);

  const t = (en: string, ar: string) => language === 'en' ? en : ar;
  const title = (code: Module) => language === 'en' ? modules[code].title : modules[code].ar;
  const openCase = (row: QueueRow) => navigate(row.module, row.id);

  const location = screen === 'overview' ? t('Overview', 'نظرة عامة')
    : screen === 'explorer' ? t('Property Explorer', 'مستكشف العقارات')
    : screen === 'staff' ? t('Staff & Access', 'الموظفون والصلاحيات')
    : title(screen);

  return (
    <div className="ops-shell" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <a href="#ops-content" className="ops-skip">
        {t('Skip to workspace', 'تخط إلى مساحة العمل')}
      </a>

      <aside className="ops-sidebar">
        <div className="ops-brand">
          <span className="ops-brand-mark" aria-hidden="true">K</span>
          <div>
            <strong>Kaizen</strong>
            <p>{t('Staff operations', 'عمليات الموظفين')}</p>
          </div>
        </div>

        <nav aria-label={t('Staff navigation', 'تنقل الموظفين')}>
          <button
            type="button"
            aria-current={screen === 'overview' ? 'page' : undefined}
            onClick={() => navigate('overview')}
          >
            <LayoutDashboard size={17} aria-hidden="true" />
            {t('Overview', 'نظرة عامة')}
          </button>

          {!!scope?.modules.length && (
            <button
              type="button"
              aria-current={screen === 'explorer' ? 'page' : undefined}
              onClick={() => navigate('explorer')}
            >
              <MapPin size={17} aria-hidden="true" />
              {t('Property Explorer', 'مستكشف العقارات')}
            </button>
          )}

          {scope?.modules.map(code => {
            const Icon = moduleIcons[code] ?? ClipboardList;

            return (
              <button
                key={code}
                type="button"
                aria-current={screen === code ? 'page' : undefined}
                onClick={() => navigate(code)}
              >
                <Icon size={17} aria-hidden="true" />
                {title(code)}
              </button>
            );
          })}

          {scope?.allAccess && (
            <button
              type="button"
              aria-current={screen === 'staff' ? 'page' : undefined}
              onClick={() => navigate('staff')}
            >
              <BadgeCheck size={17} aria-hidden="true" />
              {t('Staff & Access', 'الموظفون والصلاحيات')}
            </button>
          )}
        </nav>
      </aside>

      <div className="ops-main" id="ops-content" tabIndex={-1}>
        <header className="ops-top">
          <div>
            <p className="ops-current">{t('Staff portal', 'بوابة الموظفين')} / {location}</p>
            <h1>
              {scope?.allAccess
                ? t('Company Administrator', 'مسؤول الشركة')
                : t('Staff workspace', 'مساحة عمل الموظفين')}
            </h1>
            <p className="ops-hint" dir="ltr">{email}</p>
          </div>

          <div className="ops-actions">
            {scope && (
              <label className="ops-inline-label">
                {t('Market', 'السوق')}
                <select
                  value={visibleMarket ?? ''}
                  disabled={!scope.allAccess && market === null && scope.market !== null}
                  onChange={event => {
                    setMarket((event.target.value || null) as Market | null);
                    setCaseId(null);
                  }}
                >
                  <option value="">{t('Qatar and Dubai', 'قطر ودبي')}</option>
                  <option value="QATAR">{t('Qatar', 'قطر')}</option>
                  <option value="DUBAI">{t('Dubai', 'دبي')}</option>
                </select>
              </label>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              lang={language === 'en' ? 'ar' : 'en'}
              onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            >
              {t('العربية', 'English')}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={signingOut}
              onClick={onSignOut}
            >
              {t('Sign out', 'تسجيل الخروج')}
            </button>
          </div>
        </header>

        {error && <p className="notice error" role="alert">{error}</p>}
        {!overview && !error && (
          <p role="status">{t('Loading workspace…', 'جار تحميل مساحة العمل…')}</p>
        )}

        {overview && screen === 'overview' && (
          <>
            <h2>{t('Needs attention', 'يتطلب الانتباه')}</h2>
            {overview.attention.length === 0 ? (
              <p>{t('No open cases in your scope.', 'لا توجد حالات مفتوحة في نطاقك.')}</p>
            ) : (
              <ul className="ops-records">
                {overview.attention.map(row => (
                  <li key={row.id}>
                    <button type="button" className="ops-text-link" onClick={() => openCase(row)}>
                      {row.title}
                    </button>
                    <p>
                      {title(row.module)} · {row.market} · {label(row.priority)} · {recordDate(row.dueAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <h2>{t('Module workload', 'عبء العمل حسب الوحدة')}</h2>
            <div className="ops-metrics">
              {scope?.modules.map(code => {
                const counts = overview.queues.find(row => row.module === code);

                return (
                  <button
                    type="button"
                    key={code}
                    className="ops-card ops-metric-link"
                    onClick={() => navigate(code)}
                  >
                    <strong>{title(code)}</strong>
                    <span>
                      {counts?.openCount ?? 0} {t('open', 'مفتوحة')} ·{' '}
                      {counts?.overdueCount ?? 0} {t('overdue', 'متأخرة')}
                    </span>
                  </button>
                );
              })}
            </div>

            <h2>{t('Portfolio occupancy', 'إشغال المحفظة')}</h2>
            <div className="ops-metrics">
              {overview.occupancy.map(row => (
                <article className="ops-card" key={row.market}>
                  <h3>{row.market}</h3>
                  <p>
                    {row.propertyCount} {t('properties', 'عقارات')} ·{' '}
                    {row.occupiedUnits}/{row.totalUnits} {t('units occupied', 'وحدات مشغولة')}
                  </p>
                </article>
              ))}
            </div>

            {scope?.allAccess && (
              <StaffInsights key={visibleMarket ?? 'all'} market={visibleMarket} language={language} />
            )}
            {scope?.modules.length === 0 && (
              <p>{t('Your account has no module assignment.', 'لا توجد وحدة مخصصة لحسابك.')}</p>
            )}
          </>
        )}

        {scope?.modules.length && screen === 'explorer'
          ? propertyExplorer ?? (
            <Explorer
              key={visibleMarket ?? 'all'}
              market={visibleMarket}
              allAccess={scope.allAccess}
              onCase={openCase}
            />
          )
          : null}

        {scope?.allAccess && screen === 'staff' && <StaffTools>{staffAssignments}</StaffTools>}

        {module && (
          <>
            <h2>{title(module)}</h2>

            <div className="ops-actions">
              <button
                type="button"
                className="btn btn-secondary"
                aria-pressed={section === 'queue'}
                onClick={() => setSection('queue')}
              >
                {t('Work queue', 'قائمة العمل')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                aria-pressed={section === 'insights'}
                onClick={() => setSection('insights')}
              >
                {t('Evidence & AI', 'الأدلة والذكاء الاصطناعي')}
              </button>
              {module !== 'customer-care' && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  aria-pressed={section === 'tools'}
                  onClick={() => setSection('tools')}
                >
                  {t('Module tools', 'أدوات الوحدة')}
                </button>
              )}
            </div>

            {section === 'insights' && (
              <StaffInsights
                key={module + '/' + visibleMarket}
                module={module}
                market={visibleMarket}
                language={language}
              />
            )}
            {section === 'queue' && (
              <Queue
                key={module + '/' + visibleMarket + '/' + caseId}
                module={module}
                market={visibleMarket}
                initialCase={caseId}
                language={language}
              />
            )}

            {section === 'tools' && module === 'property-advertising' && (
              <AdvertisingTools key={visibleMarket} market={visibleMarket} />
            )}
            {section === 'tools' && module === 'legal-compliance' && (
              <ChecklistLibrary key={visibleMarket} market={visibleMarket} />
            )}
            {section === 'tools' && module === 'finance-profitability' && (
              <FinanceTools key={visibleMarket} market={visibleMarket} />
            )}
            {section === 'tools' && module === 'software-operations' && (
              <SoftwareTools key={visibleMarket} market={visibleMarket} />
            )}
            {section === 'tools' && module === 'crm-entitlement' && (
              <CrmTools key={visibleMarket} market={visibleMarket} />
            )}
          </>
        )}
      </div>
    </div>
  );
}