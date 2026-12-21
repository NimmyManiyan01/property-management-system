'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { billing, cities, plans, type Option } from '@/lib/enquiry-options';
import { ContactNote } from './enquiry-form';
import type { PlanChoice } from './pricing-plans';
import { useEnquiry } from './use-enquiry';

const label = (options: readonly Option[], value: string, arabic: boolean) => (arabic && options.find(([option]) => option === value)?.[1]) || value;

const text = {
  en: {
    title: 'Request Enterprise Demo', plan: 'Plan', units: 'units', clear: 'Remove the selected plan', name: 'Full Name', company: 'Company', email: 'Work Email', city: 'Primary Market', submit: 'Submit Demo Request', sending: 'Sending…',
    success: 'Thank you. Your demo request has been received.', error: 'We could not send your request. Please try again.',
  },
  ar: {
    title: 'طلب عرض توضيحي للمؤسسات', plan: 'الخطة', units: 'وحدة', clear: 'إزالة الخطة المختارة', name: 'الاسم الكامل', company: 'الشركة', email: 'البريد الإلكتروني للعمل', city: 'السوق الرئيسي', submit: 'إرسال طلب العرض التوضيحي', sending: 'جارٍ الإرسال…',
    success: 'شكرًا، تم استلام طلب العرض التوضيحي.', error: 'تعذر إرسال الطلب. حاول مرة أخرى.',
  },
};

export function DemoEnquiryForm({ arabic, choice, onClear }: { arabic: boolean; choice: PlanChoice | null; onClear: () => void }) {
  const t = arabic ? text.ar : text.en;
  const { status, submit, submitting, disabled } = useEnquiry('demo', arabic, t);
  const name = useRef<HTMLInputElement>(null);
  // Coming from a plan, the visitor can start typing straight away. The jump to #demo clears focus, so wait for it.
  useEffect(() => {
    if (!choice) return;
    const timer = window.setTimeout(() => name.current?.focus({ preventScroll: true }), 100);
    return () => window.clearTimeout(timer);
  }, [choice]);

  return <form id="demo" className="demo-panel demo-form" dir={arabic ? 'rtl' : 'ltr'} aria-labelledby="demo-title" onSubmit={submit}>
    <h2 id="demo-title">{t.title}</h2>
    {choice && <p className="demo-choice">
      <span>{t.plan}: <strong>{label(plans, choice.plan, arabic)}</strong> · {choice.units.toLocaleString('en-US')} {t.units} · {label(billing, choice.billing, arabic)}</span>
      <button type="button" onClick={onClear} aria-label={t.clear} title={t.clear}><X size={16} aria-hidden="true" /></button>
      <input type="hidden" name="plan" value={choice.plan} />
      <input type="hidden" name="units" value={choice.units} />
      <input type="hidden" name="billing" value={choice.billing} />
    </p>}
    <input ref={name} name="fullName" aria-label={t.name} placeholder={t.name} autoComplete="name" maxLength={80} pattern=".*\S.*" required />
    <input name="company" aria-label={t.company} placeholder={t.company} autoComplete="organization" maxLength={120} />
    <input name="email" type="email" aria-label={t.email} placeholder={t.email} dir={arabic ? 'auto' : 'ltr'} autoComplete="email" maxLength={254} required />
    <select name="city" aria-label={t.city} defaultValue="Doha">
      {cities.map(([value, ar]) => <option key={value} value={value}>{arabic ? `السوق: ${ar}` : `${t.city} (${value})`}</option>)}
    </select>
    <input className="demo-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <button type="submit" className="landing-btn landing-btn-primary" disabled={disabled}>{submitting ? t.sending : t.submit}</button>
    <p className={`demo-status${status ? ` is-${status.kind}` : ''}`} role="status">{status?.message}</p>
    <ContactNote arabic={arabic} />
  </form>;
}
