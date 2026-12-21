'use client';

import { useCallback, useEffect, useState } from 'react';

/** True while the site is shown in Arabic. The header switch announces changes with `kaizen-language-change`. */
export function useArabic(): boolean {
  const [arabic, setArabic] = useState(false);
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('lang');
    setArabic(requested === 'ar' || (requested !== 'en' && window.localStorage.getItem('kaizen-language') === 'ar'));
    const sync = (event: Event) => setArabic((event as CustomEvent<'en' | 'ar'>).detail === 'ar');
    window.addEventListener('kaizen-language-change', sync);
    return () => window.removeEventListener('kaizen-language-change', sync);
  }, []);
  return arabic;
}

/** Returns a function that picks the English or Arabic wording. */
export function useText() {
  const arabic = useArabic();
  return useCallback(<T,>(en: T, ar: T): T => (arabic ? ar : en), [arabic]);
}
