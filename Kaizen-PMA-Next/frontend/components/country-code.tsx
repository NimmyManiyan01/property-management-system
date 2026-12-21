'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { findCountries, splitNumber } from '@/lib/countries';
import './country-code.css';

export type Choice = { iso: string; dial: string };
export const defaultCountry: Choice = { iso: 'QA', dial: '+974' };

/** Calling-code button that opens a searchable list of countries. */
export function CountryCode({ value, onChange, arabic, name }: { value: Choice; onChange: (choice: Choice) => void; arabic: boolean; name?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const found = open ? findCountries(query) : [];

  useEffect(() => {
    if (!open) return;
    search.current?.focus({ preventScroll: true });
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  // Keep the highlighted country visible without moving the page.
  useEffect(() => {
    const item = list.current?.children[active] as HTMLElement | undefined;
    if (!open || !item || !list.current) return;
    const { scrollTop, clientHeight } = list.current;
    if (item.offsetTop < scrollTop) list.current.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > scrollTop + clientHeight) list.current.scrollTop = item.offsetTop + item.offsetHeight - clientHeight;
  }, [open, active, query]);

  function toggle() {
    setQuery('');
    setActive(Math.max(0, findCountries('').findIndex(country => country.iso === value.iso)));
    setOpen(!open);
  }

  function choose(choice?: Choice) {
    if (!choice) return;
    onChange({ iso: choice.iso, dial: choice.dial });
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }

  function onKey(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') setActive(Math.min(active + 1, found.length - 1));
    else if (event.key === 'ArrowUp') setActive(Math.max(active - 1, 0));
    else if (event.key === 'Enter') choose(found[active]);
    else if (event.key === 'Escape') { setOpen(false); button.current?.focus({ preventScroll: true }); }
    else return;
    event.preventDefault();
  }

  return <div className="country-code" ref={root} onBlur={event => { if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) setOpen(false); }}>
    <button ref={button} type="button" className="country-button" dir="ltr" aria-haspopup="listbox" aria-expanded={open} onClick={toggle}
      aria-label={arabic ? `رمز الدولة ${value.dial}. ابحث عن دولة` : `Country code ${value.dial}. Search countries`}>
      {value.dial} <ChevronDown size={15} aria-hidden="true" />
    </button>
    {name && <input type="hidden" name={name} value={value.dial} />}
    {open && <div className="country-panel">
      <div className="country-search"><Search size={16} aria-hidden="true" />
        <input ref={search} type="text" role="combobox" aria-expanded="true" aria-controls={`${id}-list`} aria-activedescendant={found[active] && `${id}-${found[active].iso}`} aria-autocomplete="list"
          autoComplete="off" aria-label={arabic ? 'ابحث عن دولة' : 'Search countries'} placeholder={arabic ? 'ابحث عن دولة أو رمز' : 'Search country or code'} value={query}
          onChange={event => { setQuery(event.target.value); setActive(0); }} onKeyDown={onKey} />
      </div>
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={arabic ? 'الدول' : 'Countries'}>
        {found.map((country, index) => <li key={country.iso} id={`${id}-${country.iso}`} role="option" aria-selected={country.iso === value.iso} className={index === active ? 'is-active' : undefined}
          onPointerDown={event => event.preventDefault()} onClick={() => choose(country)}>
          <span>{arabic ? country.ar : country.en}</span><bdi dir="ltr">{country.dial}</bdi>
        </li>)}
      </ul>
      {!found.length && <p role="status">{arabic ? 'لا توجد دولة مطابقة.' : 'No matching country.'}</p>}
    </div>}
  </div>;
}

/** Country code and number for the enquiry forms. Sends `phoneCode` and `phone`; useEnquiry joins them. */
export function PhoneInput({ id, required, arabic, title }: { id: string; required: boolean; arabic: boolean; title: string }) {
  const [country, setCountry] = useState(defaultCountry);
  return <div className="phone-input">
    <CountryCode value={country} onChange={setCountry} arabic={arabic} name="phoneCode" />
    <input id={id} name="phone" type="tel" dir="ltr" autoComplete="tel" required={required} maxLength={22} placeholder={country.iso === 'QA' ? '5012 3456' : undefined}
      pattern="(\+|00)?[\d \(\)\-]{4,20}" title={title}
      onBlur={event => {
        // A number pasted or filled in with its own code sets the country.
        const full = splitNumber(event.target.value);
        if (full) { setCountry(full.country); event.target.value = full.number; }
      }} />
  </div>;
}
