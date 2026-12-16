'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Building2, List, Map as MapIcon, MapPin, Search, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { fields, messageOf, request } from '@/lib/api';
import { base, label, pathWith, post, type Market, type Property, type QueueRow } from './model';

import './explorer.css';
import { demoPhotos, demoPortfolio } from './demo-photos';

const PropertyMap = dynamic(() => import('./property-map'), {
  ssr: false,
  loading: () => <div className="portfolio-map-loading" role="status">Loading map…</div>,
});

const types = [
  { value: '', label: 'All types' },
  { value: 'RESIDENTIAL', label: 'Residential' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'MIXED_USE', label: 'Mixed use' },
  { value: 'OTHER', label: 'Other' },
] as const;

const displayName = (property: Property) => property.title.replace(/^\[Demo\] /, '');

function PropertyPhoto({ property, preview = false }: {
  property: Property;
  preview?: boolean;
}) {
  const photo = demoPhotos.get(property.market + '/' + property.title);

  return (
    <div className="portfolio-photo">
      {photo ? (
        <Image src={photo} alt="" fill unoptimized
          loading={preview ? 'eager' : 'lazy'}
          sizes={preview ? '360px' : '96px'} />
      ) : <Building2 aria-hidden="true" size={preview ? 34 : 25} />}
    </div>
  );
}

export function Explorer({ market, allAccess, onCase }: {
  market: Market | null;
  allAccess: boolean;
  onCase: (row: QueueRow) => void;
}) {
  const [filters, setFilters] = useState({ q: '', type: '', bbox: '' });
  const [rows, setRows] = useState<Property[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [plan, setPlan] = useState<{ id: number; cases: QueueRow[] }>();
  const [planError, setPlanError] = useState('');
  const [mapVisible, setMapVisible] = useState(true);
  const [editing, setEditing] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  const selectedIndex = rows.findIndex(row => row.id === selected);
  const active = rows[selectedIndex];

  // Cards and map markers share the same scoped REST response.
  useEffect(() => {
    let cancelled = false;
    setBusy(true);
    setError('');

    request<Property[]>(pathWith(base + '/properties', { market, ...filters }))
      .then(result => {
        if (cancelled) return;
        setRows(result);
        setSelected(id => result.some(row => row.id === id) ? id : null);
      })
      .catch(failure => {
        if (cancelled) return;
        setError(messageOf(failure));
        setRows([]);
        setSelected(null);
      })
      .finally(() => { if (!cancelled) setBusy(false); });

    return () => { cancelled = true; };
  }, [market, filters, revision]);

  useEffect(() => {
    if (selected === null) return;
    let cancelled = false;
    setPlan(undefined);
    setPlanError('');

    request<QueueRow[]>(base + '/properties/' + selected + '/plan')
      .then(cases => { if (!cancelled) setPlan({ id: selected, cases }); })
      .catch(failure => { if (!cancelled) setPlanError(messageOf(failure)); });

    return () => { cancelled = true; };
  }, [selected, market, revision]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setFilters(previous => ({ ...previous, q: fields(data, 'q').trim() }));
  }

  function step(offset: number) {
    const next = rows[selectedIndex + offset];
    if (next) setSelected(next.id);
  }

  return (
    <div className="portfolio">
      <header className="portfolio-title">
        <div>
          <p className="portfolio-context">Portfolio / Property Explorer</p>
          <h2>Property Explorer</h2>
          <p>Explore {market === 'DUBAI' ? 'Dubai' : market === 'QATAR' ? 'Qatar' : 'Qatar and Dubai'} properties and their open cases.</p>
        </div>
        <details className="portfolio-photo-credits">
          <summary>Illustrative area photos</summary>
            <ul>
            {demoPortfolio.map(property => (
              <li key={property.title}>
               <a href={property.source}>{property.credit}</a>
                {' · '}<a href={property.license}>License</a>
               </li>
              ))}
             </ul>
            </details>

        <div className="ops-actions">
          <div className="portfolio-toggle" role="group" aria-label="Explorer view">
            <button type="button" aria-pressed={mapVisible} onClick={() => setMapVisible(true)}>
              <MapIcon size={16} aria-hidden="true" /> Map &amp; list
            </button>
            <button type="button" aria-pressed={!mapVisible} onClick={() => setMapVisible(false)}>
              <List size={16} aria-hidden="true" /> List only
            </button>
          </div>
          {allAccess && (
            <button type="button" className="btn btn-secondary" aria-expanded={editing}
              onClick={() => setEditing(value => !value)}>
              {editing ? 'Close editor' : 'Edit map profile'}
            </button>
          )}
        </div>
      </header>

      {allAccess && editing && (
        <ProfileForm key={active?.id ?? 'new'} property={active} market={market}
          onSaved={() => {
            setEditing(false);
            setRevision(value => value + 1);
          }} />
      )}

      <div className={'portfolio-grid' + (mapVisible ? '' : ' portfolio-grid-list')}>
        <section className="portfolio-results" aria-label="Property results" aria-busy={busy}>
          <div className="portfolio-filters">
            <div className="portfolio-results-title">
              <h3>Properties</h3>
              <span role="status">
                {busy ? 'Updating results…' : rows.length === 250
                  ? '250 shown'
                  : rows.length + (rows.length === 1 ? ' result' : ' results')}
              </span>
            </div>

            <form className="portfolio-search" onSubmit={search} role="search" aria-label="Search portfolio">
              <input name="q" type="search" aria-label="Property, district, or city" maxLength={120}
                placeholder="Property, district, or city" />
              <button type="submit" className="btn btn-primary">
                <Search size={16} aria-hidden="true" /> Search
              </button>
            </form>

            <div className="portfolio-chips" role="group" aria-label="Filter by property type">
              {types.map(type => (
                <button key={type.value} type="button" aria-pressed={filters.type === type.value}
                  onClick={() => setFilters(previous => ({ ...previous, type: type.value }))}>
                  {type.label}
                </button>
              ))}
            </div>

            {filters.bbox && (
              <button type="button" className="ops-text-link"
                onClick={() => setFilters(previous => ({ ...previous, bbox: '' }))}>
                Clear map area filter
              </button>
            )}
          </div>

          <div className="portfolio-list">
            {error && <p className="notice error" role="alert">{error}</p>}
            {!error && !busy && rows.length === 0 && <p>There are no properties in this view. Try another filter.</p>}

            {rows.map(property => {
              const ratio = property.totalUnits ? property.occupiedUnits / property.totalUnits : null;

              return (
                <button type="button" className="portfolio-card" key={property.id}
                  aria-pressed={selected === property.id} onClick={() => setSelected(property.id)}>
                  <PropertyPhoto property={property} />
                  <span className="portfolio-card-body">
                    <span className="portfolio-meta">
                      {property.market} · {label(property.propertyType)}
                      {property.title.startsWith('[Demo] ') && <span className="portfolio-badge">Demo</span>}
                    </span>
                    <strong>{displayName(property)}</strong>
                    <span className="portfolio-muted">{property.district} · {property.city}</span>
                    <span className="portfolio-occupancy">
                      <span>{property.occupiedUnits}/{property.totalUnits} occupied</span>
                      <span>{ratio === null ? '—' : Math.round(ratio * 100) + '%'}</span>
                    </span>
                    <span className="portfolio-meter" aria-hidden="true">
                      <span style={{ width: (ratio ?? 0) * 100 + '%' }} />
                    </span>
                    <span className="portfolio-meta">
                      {label(property.locationQuality)} location · {label(property.publicationState)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {mapVisible && (
          <section className="portfolio-map" aria-label="Property map panel">
            <PropertyMap rows={rows} selected={selected} onSelect={setSelected} market={market}
              onBounds={bbox => setFilters(previous => ({ ...previous, bbox }))} />

            {active && (
              <aside className="portfolio-preview" aria-label="Selected property">
                <header>
                  <div>
                    <p className="portfolio-meta">Property #{active.id} · {active.market === 'QATAR' ? 'QAR' : 'AED'}</p>
                    <h3>{displayName(active)}</h3>
                  </div>
                  <div className="portfolio-preview-actions">
                    <button type="button" aria-label="Previous property" disabled={selectedIndex <= 0}
                      onClick={() => step(-1)}><ArrowLeft size={16} aria-hidden="true" /></button>
                    <button type="button" aria-label="Next property" disabled={selectedIndex >= rows.length - 1}
                      onClick={() => step(1)}><ArrowRight size={16} aria-hidden="true" /></button>
                    <button type="button" aria-label="Close property preview" onClick={() => setSelected(null)}>
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>
                </header>

                <PropertyPhoto property={active} preview />
                <p className="portfolio-location">
                  <MapPin size={16} aria-hidden="true" />
                  {active.district}, {active.city} · {label(active.locationQuality)} location
                </p>
                <dl className="portfolio-unit-stats">
                  <div><dt>Units</dt><dd>{active.totalUnits}</dd></div>
                  <div><dt>Occupied</dt><dd>{active.occupiedUnits}</dd></div>
                  <div><dt>Vacant</dt><dd>{active.totalUnits - active.occupiedUnits}</dd></div>
                </dl>
                <a className="btn btn-primary" href="#portfolio-action-plan">View action plan</a>
              </aside>
            )}
          </section>
        )}
      </div>

      {active && (
        <section className="portfolio-plan" id="portfolio-action-plan" tabIndex={-1}>
          <header className="ops-section-title">
            <h3>Property action plan</h3>
            <span className="portfolio-muted">{displayName(active)} · #{active.id}</span>
          </header>

          {planError ? <p className="notice error" role="alert">{planError}</p>
            : plan?.id !== active.id ? <p role="status">Loading visible cases…</p>
            : plan.cases.length === 0 ? <p>No open cases in your scope.</p>
            : (
              <ul className="ops-records">
                {plan.cases.map(row => (
                  <li key={row.id}>
                    <button type="button" className="ops-text-link" onClick={() => onCase(row)}>{row.title}</button>
                    <span> · {label(row.status)} · {label(row.priority)}</span>
                  </li>
                ))}
              </ul>
            )}
        </section>
      )}
    </div>
  );
}

function ProfileForm({ property, market, onSaved }: {
  property?: Property;
  market: Market | null;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const number = (name: string) => Number(fields(data, name));
    const coord = (name: string) => fields(data, name) ? number(name) : null;

    setSaving(true);
    setError('');

    try {
      await post('/properties/profile', {
        propertyId: number('propertyId'),
        market: fields(data, 'market'),
        district: fields(data, 'district'),
        propertyType: fields(data, 'propertyType'),
        latitude: coord('latitude'),
        longitude: coord('longitude'),
        locationQuality: fields(data, 'locationQuality'),
        totalUnits: number('totalUnits'),
        occupiedUnits: number('occupiedUnits'),
      });
      onSaved();
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="ops-form" onSubmit={saveProfile}>
      <label>Existing property ID<input type="number" name="propertyId" min="1" required defaultValue={property?.id} /></label>
      <label>
        Market
        <select name="market" defaultValue={property?.market ?? market ?? 'QATAR'}>
          <option>QATAR</option><option>DUBAI</option>
        </select>
      </label>
      <label>District<input name="district" maxLength={100} required defaultValue={property?.district} /></label>
      <label>
        Property type
        <select name="propertyType" defaultValue={property?.propertyType ?? 'RESIDENTIAL'}>
          {types.filter(type => type.value).map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
      </label>
      <label>Latitude<input name="latitude" type="number" step="any" min="-90" max="90" defaultValue={property?.latitude ?? ''} /></label>
      <label>Longitude<input name="longitude" type="number" step="any" min="-180" max="180" defaultValue={property?.longitude ?? ''} /></label>
      <label>
        Location quality
        <select name="locationQuality" defaultValue={property?.locationQuality ?? 'MISSING'}>
          <option>MISSING</option><option>APPROXIMATE</option><option>VERIFIED</option>
        </select>
      </label>
      <label>Total units<input name="totalUnits" type="number" min="0" max="100000" required defaultValue={property?.totalUnits ?? 0} /></label>
      <label>Occupied units<input name="occupiedUnits" type="number" min="0" max="100000" required defaultValue={property?.occupiedUnits ?? 0} /></label>
      {error && <p className="notice error ops-wide" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save map profile'}</button>
    </form>
  );
}