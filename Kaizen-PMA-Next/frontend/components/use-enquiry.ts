'use client';

import { useEffect, useState, type FormEvent } from 'react';

type Messages = { success: string; error: string };

/** Sends an enquiry form to /api/demo-requests. A `fullName` field, if present, is split into first and last name. */
export function useEnquiry(kind: 'demo' | 'property' | 'contact' | 'vendor' | 'newsletter', arabic: boolean, messages: Messages) {
  const [status, setStatus] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Until React is running, a submit would reload the page and lose the enquiry.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { fullName, phoneCode, ...values } = Object.fromEntries(new FormData(form).entries());
    const [firstName, ...rest] = String(fullName ?? '').trim().split(/\s+/);
    const phone = String(values.phone ?? '').trim();
    if (phone) values.phone = /^(\+|00)/.test(phone) ? phone.replace(/^00/, '+') : `${phoneCode ?? ''} ${phone}`.trim();
    setSubmitting(true);
    setStatus(null);
    try {
      const response = await fetch('/api/demo-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...values, kind, firstName, lastName: rest.join(' '), language: arabic ? 'ar' : 'en' }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        // Server messages are English only.
        throw new Error((!arabic && result.detail) || messages.error);
      }
      form.reset();
      setStatus({ kind: 'success', message: messages.success });
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error && !(error instanceof TypeError) ? error.message : messages.error });
    } finally {
      setSubmitting(false);
    }
  }

  return { status, submit, submitting, disabled: !ready || submitting };
}
