'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Option } from '@/lib/enquiry-options';
import { PhoneInput } from './country-code';
import { useEnquiry } from './use-enquiry';
import './property-enquiry-form.css';

type Pair = readonly [en: string, ar: string];
type Field = {
  name: string;
  label: Pair;
  type?: 'text' | 'tel' | 'email' | 'number' | 'select' | 'textarea';
  options?: readonly Option[];
  value?: string;
  optional?: boolean;
  /** `full` spans the card; `mobile` spans it on phones only. */
  wide?: 'full' | 'mobile';
  maxLength?: number;
};

export const nameField: Field = { name: 'fullName', label: ['Full name', 'الاسم الكامل'], wide: 'mobile', maxLength: 80 };
export const phoneField: Field = { name: 'phone', type: 'tel', label: ['Phone number', 'رقم الهاتف'], wide: 'mobile' };
export const emailField: Field = { name: 'email', type: 'email', label: ['Email address', 'البريد الإلكتروني'], wide: 'mobile' };

const phoneHint: Pair = ['Choose your country code, then enter your number.', 'اختر رمز الدولة ثم أدخل رقمك.'];
const complete: Record<string, string> = { fullName: 'name', company: 'organization' };

export function ContactNote({ arabic }: { arabic: boolean }) {
  return <p className="enquiry-note">{arabic ? 'نستخدم هذه البيانات للرد على طلبك فقط. ' : 'We use these details only to answer your enquiry. '}
    <Link href="/privacy">{arabic ? 'إشعار الخصوصية' : 'Privacy notice'}</Link></p>;
}

export function EnquiryForm({ id, kind, arabic, title, lede, fields, submit: label, success, children }: {
  id: string;
  kind: 'property' | 'contact' | 'vendor';
  arabic: boolean;
  title: Pair;
  lede: Pair;
  fields: Field[];
  submit: Pair;
  success: Pair;
  children?: ReactNode;
}) {
  const t = (pair: Pair) => pair[arabic ? 1 : 0];
  const { status, submit, submitting, disabled } = useEnquiry(kind, arabic, {
    success: t(success), error: t(['We could not send your details. Please try again.', 'تعذر إرسال التفاصيل. حاول مرة أخرى.']),
  });

  function control(field: Field) {
    const common = { name: field.name, required: !field.optional, maxLength: field.maxLength ?? 120 };
    switch (field.type) {
      case 'select': return <select name={field.name} defaultValue={field.value ?? ''} required={!field.optional}>
        <option value="" disabled={!field.optional}>{t(['Select', 'اختر'])}</option>
        {field.options?.map(([value, ar]) => <option key={value} value={value}>{arabic ? ar : value}</option>)}
      </select>;
      case 'textarea': return <textarea {...common} maxLength={600} rows={4} />;
      case 'number': return <input name={field.name} type="number" inputMode="numeric" min={1} max={100000} step={1} required={!field.optional} />;
      case 'tel': return <PhoneInput id={`${id}-${field.name}`} required={!field.optional} arabic={arabic} title={t(phoneHint)} />;
      case 'email': return <input {...common} type="email" dir="ltr" autoComplete="email" placeholder="name@company.com" maxLength={254} />;
      default: return <input {...common} autoComplete={complete[field.name]} pattern={field.optional ? undefined : '.*\\S.*'} />;
    }
  }

  return <form id={id} className="property-form" dir={arabic ? 'rtl' : 'ltr'} aria-labelledby={`${id}-title`} onSubmit={submit}>
    <div className="is-wide"><h2 id={`${id}-title`}>{t(title)}</h2><p>{t(lede)}</p></div>
    {children}
    {fields.map(field => {
      const width = field.wide === 'full' ? 'is-wide' : field.wide === 'mobile' ? 'is-wide-mobile' : undefined;
      const name = <>{t(field.label)} {field.optional ? <small>({t(['optional', 'اختياري'])})</small> : <b aria-hidden="true">*</b>}</>;
      // The phone field holds two controls, so its label points at the number instead of wrapping both.
      return field.type === 'tel'
        ? <div key={field.name} className={`property-field ${width ?? ''}`}><label htmlFor={`${id}-${field.name}`}><span>{name}</span></label>{control(field)}</div>
        : <label key={field.name} className={width}><span>{name}</span>{control(field)}</label>;
    })}
    <input className="property-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <button type="submit" className="landing-btn landing-btn-primary is-wide" disabled={disabled}>{submitting ? t(['Sending…', 'جارٍ الإرسال…']) : t(label)}</button>
    <p className={`property-status is-wide${status ? ` is-${status.kind}` : ''}`} role="status">{status?.message}</p>
    <div className="is-wide"><ContactNote arabic={arabic} /></div>
  </form>;
}
