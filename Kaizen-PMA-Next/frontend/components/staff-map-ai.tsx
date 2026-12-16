'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { fields, messageOf, request } from '@/lib/api';
import 'maplibre-gl/dist/maplibre-gl.css';
import './staff-map-ai.css';

const base = '/staff/workspace/map-ai';
const basemap = process.env.NEXT_PUBLIC_KAIZEN_MAP_STYLE_URL;
const pageSize = 250;

const markets = ['QATAR', 'DUBAI'] as const;
const propertyTypes = ['RESIDENTIAL', 'COMMERCIAL', 'MIXED_USE', 'OTHER'];

const marketView = {
  QATAR: { center: [51.53, 25.30] as [number, number], zoom: 10 },
  DUBAI: { center: [55.27, 25.16] as [number, number], zoom: 10 },
};

type Scope = {
  allAccess: boolean;
  modules: string[];
  market: string | null;
};

type Pin = {
  id: number;
  title: string;
  city: string;
  market: string | null;
  district: string | null;
  latitude: number | null;
  longitude: number | null;
  locationQuality: string | null;
  propertyType: string | null;
  totalUnits: number | null;
  occupiedUnits: number | null;
};

type CaseRow = {
  id: number;
  title: string;
  module: string;
  status: string;
};

type Brief = {
  mode: 'LOCAL_MODEL' | 'RULE_BASED';
  text: string;
  evidence: string;
};

function post<T>(path: string, body: object) {
  return request<T>(base + path, { method: 'POST', body });
}

function features(rows: Pin[]) {
  return {
    type: 'FeatureCollection' as const,
    features: rows.flatMap(row => {
      if (row.longitude == null || row.latitude == null) {
        return [];
      }

      return [{
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [row.longitude, row.latitude],
        },
        properties: {
          id: row.id,
          quality: row.locationQuality,
        },
      }];
    }),
  };
}

export function StaffMapAi() {
  const [scope, setScope] = useState<Scope>();
  const [rows, setRows] = useState<Pin[]>([]);
  const [selected, setSelected] = useState<Pin>();
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [brief, setBrief] = useState<{ propertyId: number; value: Brief }>();

  const [language, setLanguage] = useState('en');
  const [query, setQuery] = useState('');
  const [market, setMarket] = useState('');
  const [bbox, setBbox] = useState('');
  const [before, setBefore] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [listOnly, setListOnly] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingProperties, setLoadingProperties] = useState(false);

  useEffect(() => {
    let active = true;

    request<Scope>(base + '/scope')
      .then(value => {
        if (active) setScope(value);
      })
      .catch(failure => {
        if (active) setError(messageOf(failure));
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!scope) return;

    let active = true;
    setLoadingProperties(true);

    const params = new URLSearchParams();

    if (query) params.set('q', query);
    if (market) params.set('market', market);
    if (bbox) params.set('bbox', bbox);
    if (before !== null) params.set('before', String(before));

    request<Pin[]>(base + '/properties?' + params)
      .then(value => {
        if (!active) return;

        setHasMore(value.length === pageSize);
        setRows(previous => before === null ? value : [...previous, ...value]);

        if (before === null) {
          setSelected(previous => value.find(row => row.id === previous?.id));
        }
      })
      .catch(failure => {
        if (!active) return;

        setError(messageOf(failure));
        setHasMore(false);

        if (before === null) {
          setRows([]);
          setSelected(undefined);
        }
      })
      .finally(() => {
        if (active) setLoadingProperties(false);
      });

    return () => { active = false; };
  }, [scope, query, market, bbox, refresh, before]);

  useEffect(() => {
    const id = selected?.id;
    if (!id || selected?.market == null) return;

    let active = true;

    request<CaseRow[]>(base + '/properties/' + id + '/cases')
      .then(value => {
        if (active) setCases(value);
      })
      .catch(failure => {
        if (active) setError(messageOf(failure));
      });

    return () => { active = false; };
  }, [selected?.id, selected?.market, refresh]);

  function select(row: Pin) {
    if (selected?.id !== row.id) {
      setCases([]);
      setBrief(undefined);
      setError('');
    }

    setSelected({ ...row });
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    setError('');
    setBefore(null);
    setQuery(fields(form, 'q'));
    setBbox('');
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');

    try {
      await action();
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const coordinate = (key: string) => {
      const value = fields(form, key);
      return value ? Number(value) : null;
    };

    void run(async () => {
      await post('/properties/profile', {
        propertyId: Number(fields(form, 'propertyId')),
        market: fields(form, 'market'),
        district: fields(form, 'district'),
        propertyType: fields(form, 'propertyType'),
        latitude: coordinate('latitude'),
        longitude: coordinate('longitude'),
        locationQuality: fields(form, 'locationQuality'),
        totalUnits: Number(fields(form, 'totalUnits')),
        occupiedUnits: Number(fields(form, 'occupiedUnits')),
      });

      setBefore(null);
      setBbox('');
      setRefresh(value => value + 1);
    });
  }

  function createCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;

    const form = new FormData(event.currentTarget);
    const id = selected.id;

    void run(async () => {
      await post<CaseRow>('/properties/' + id + '/cases', {
        module: fields(form, 'module'),
        title: fields(form, 'title'),
      });

      setBefore(null);
      setRefresh(value => value + 1);
    });
  }

  function draftBrief(caseId: number, propertyId: number) {
    setBrief(undefined);

    void run(async () => {
      const value = await post<Brief>('/brief', { caseId, language });
      setBrief({ propertyId, value });
    });
  }

  const mappedCount = rows.filter(
    row => row.latitude != null && row.longitude != null
  ).length;

  const visibleBrief =
    brief && brief.propertyId === selected?.id ? brief.value : undefined;

  return (
    <section className="kma" aria-labelledby="kma-title">
      <header className="kma-header">
        <h2 id="kma-title">Property Explorer &amp; AI</h2>
        {scope && (
          <button
            type="button"
            className="kma-button"
            aria-pressed={listOnly}
            onClick={() => setListOnly(!listOnly)}
          >
            {listOnly ? 'Show map' : 'List only'}
          </button>
        )}
      </header>

      {error && <p className="notice error" role="alert">{error}</p>}
      {!scope && !error && <p role="status">Loading property access…</p>}

      {scope && <>
        <div className="kma-toolbar">
          <label>
            Market
            <select
              value={scope.market ?? market}
              disabled={!!scope.market}
              onChange={event => {
                setError('');
                setBefore(null);
                setMarket(event.target.value);
                setBbox('');
              }}
            >
              <option value="">All permitted markets</option>
              {markets.map(value => <option key={value}>{value}</option>)}
            </select>
          </label>

          <form className="kma-search" onSubmit={search}>
            <label>
              Search properties
              <input name="q" maxLength={120} placeholder="Building, city or district" />
            </label>
            <button className="btn btn-primary">Search</button>
          </form>

          {bbox && (
            <button
              type="button"
              className="kma-button"
              onClick={() => {
                setError('');
                setBefore(null);
                setBbox('');
              }}
            >
              Clear map area
            </button>
          )}
        </div>

        <p className="kma-summary" role="status">
          {loadingProperties
            ? 'Loading properties…'
            : `${rows.length} properties loaded · ${mappedCount} on map`}
        </p>

        <div className={listOnly ? 'kma-list-only' : 'kma-grid'}>
          <div className="kma-results" aria-label="Property results">
            {!loadingProperties && !error && rows.length === 0 &&
              <p>No properties match the current filters.</p>}

            <ul className="kma-list">
              {rows.map(row => {
                const needsLocation = row.latitude == null || row.longitude == null;
                const locationLabel = needsLocation
                  ? 'Location needed'
                  : row.locationQuality === 'VERIFIED' ? 'Verified pin' : 'Approximate pin';

                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      className="kma-property-card"
                      aria-pressed={selected?.id === row.id}
                      onClick={() => select(row)}
                    >
                      <strong>{row.title}</strong>
                      <span>{[row.district, row.city].filter(Boolean).join(', ')}</span>
                      <span className={'kma-pin-label' + (needsLocation ? ' kma-pin-missing' : '')}>
                        {locationLabel}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {hasMore && rows.length > 0 && (
              <button
                type="button"
                className="kma-button"
                disabled={loadingProperties}
                onClick={() => setBefore(rows[rows.length - 1].id)}
              >
                Load more properties
              </button>
            )}
          </div>

          {!listOnly && (
            <PropertyMap
              rows={rows}
              selected={selected}
              market={scope.market ?? market}
              choose={select}
              applyBounds={value => {
                setError('');
                setBefore(null);
                setBbox(value);
              }}
            />
          )}
        </div>

        {scope.allAccess && (
          <details className="kma-details">
            <summary>Add or update a property map profile</summary>

            <form key={selected?.id ?? 'manual'} className="kma-form" onSubmit={saveProfile}>
              <label>
                Existing property ID
                <input name="propertyId" type="number" min="1" defaultValue={selected?.id} required />
              </label>

              <label>
                Market
                <select name="market" defaultValue={selected?.market ?? (market || 'QATAR')}>
                  {markets.map(value => <option key={value}>{value}</option>)}
                </select>
              </label>

              <label>
                District
                <input name="district" defaultValue={selected?.district ?? ''} required maxLength={100} />
              </label>

              <label>
                Type
                <select name="propertyType" defaultValue={selected?.propertyType ?? 'RESIDENTIAL'}>
                  {propertyTypes.map(value => <option key={value}>{value}</option>)}
                </select>
              </label>

              <label>
                Latitude
                <input
                  name="latitude"
                  defaultValue={selected?.latitude ?? ''}
                  type="number"
                  min="-90"
                  max="90"
                  step="any"
                />
              </label>

              <label>
                Longitude
                <input
                  name="longitude"
                  defaultValue={selected?.longitude ?? ''}
                  type="number"
                  min="-180"
                  max="180"
                  step="any"
                />
              </label>

              <label>
                Location quality
                <select name="locationQuality" defaultValue={selected?.locationQuality ?? 'MISSING'}>
                  <option value="MISSING">Missing</option>
                  <option value="APPROXIMATE">Approximate</option>
                  <option value="VERIFIED">Verified</option>
                </select>
              </label>

              <label>
                Total units
                <input name="totalUnits" type="number" min="0"
                  defaultValue={selected?.totalUnits ?? 0} required />
              </label>

              <label>
                Occupied units
                <input name="occupiedUnits" type="number" min="0"
                  defaultValue={selected?.occupiedUnits ?? 0} required />
              </label>

              <button className="btn btn-primary" disabled={busy}>Save map profile</button>
            </form>
          </details>
        )}

        {selected && selected.market == null &&
          <p role="status">Save a map profile for {selected.title} before creating staff cases.</p>}

        {selected && selected.market != null && (
          <section className="kma-cases">
            <h3>{selected.title} · Staff cases</h3>

            <form className="kma-form" onSubmit={createCase}>
              <label>
                Module
                <select name="module">
                  {scope.modules.map(value => (
                    <option value={value} key={value}>{value.replaceAll('-', ' ')}</option>
                  ))}
                </select>
              </label>

              <label>
                Case title
                <input name="title" required maxLength={160} />
              </label>

              <button className="btn btn-primary" disabled={busy}>Create case</button>
            </form>

            <label>
              Briefing language{' '}
              <select value={language} onChange={event => setLanguage(event.target.value)}>
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
            </label>

            <ul className="kma-list">
              {cases.map(row => (
                <li className="kma-case-row" key={row.id}>
                  <span>#{row.id} · {row.title} · {row.status}</span>
                  <button
                    type="button"
                    className="kma-button"
                    disabled={busy}
                    onClick={() => draftBrief(row.id, selected.id)}
                  >
                    Draft briefing
                  </button>
                </li>
              ))}
            </ul>

            {visibleBrief && (
              <div className="kma-brief" role="status">
                <strong>
                  {visibleBrief.mode === 'LOCAL_MODEL'
                    ? 'AI draft for review'
                    : 'Structured briefing'}
                </strong>
                <p dir="auto">{visibleBrief.text}</p>
                <p>{visibleBrief.evidence}</p>
              </div>
            )}
          </section>
        )}
      </>}
    </section>
  );
}

function PropertyMap({
  rows, selected, market, choose, applyBounds,
}: {
  rows: Pin[];
  selected?: Pin;
  market: string;
  choose: (row: Pin) => void;
  applyBounds: (value: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const current = useRef({ rows, choose });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    current.current = { rows, choose };
  }, [rows, choose]);

  useEffect(() => {
    let active = true;
    let cleanup = () => {};

    void Promise.all([import('maplibre-gl'), import('pmtiles')])
      .then(([lib, tiles]) => {
        if (!active || !host.current) return;

        const protocol = new tiles.Protocol();
        lib.addProtocol('pmtiles', protocol.tile);
        cleanup = () => lib.removeProtocol('pmtiles');

        const instance = new lib.Map({
          container: host.current,
          style: basemap || {
            version: 8,
            sources: {},
            layers: [{
              id: 'background',
              type: 'background',
              paint: { 'background-color': '#e2ebee' },
            }],
          },
          center: [53.35, 25.1],
          zoom: 6,
          minZoom: 3,
        });

        map.current = instance;

        cleanup = () => {
          instance.remove();
          map.current = null;
          lib.removeProtocol('pmtiles');
        };

        instance.addControl(new lib.NavigationControl());

        instance.on('load', () => {
          instance.addSource('staff-properties', {
            type: 'geojson',
            data: features(current.current.rows),
          });

          instance.addLayer({
            id: 'staff-pins',
            type: 'circle',
            source: 'staff-properties',
            paint: {
              'circle-radius': 8,
              'circle-stroke-width': 2,
              'circle-stroke-color': '#fff',
              'circle-color': ['match', ['get', 'quality'], 'VERIFIED', '#173b61', '#95671e'],
            },
          });

          setReady(true);
        });

        instance.on('click', 'staff-pins', event => {
          const id = Number(event.features?.[0].properties?.id);
          const row = current.current.rows.find(item => item.id === id);
          if (row) current.current.choose(row);
        });

        instance.on('error', () => {
          if (active) {
            setError('A map layer could not load. You can still use the property list.');
          }
        });
      })
      .catch(() => {
        if (active) setError('Map rendering is unavailable on this device.');
      });

    return () => {
      active = false;
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (ready) {
      map.current?.getSource<GeoJSONSource>('staff-properties')?.setData(features(rows));
    }
  }, [ready, rows]);

  useEffect(() => {
    if (!ready || selected) return;

    if (market === 'QATAR' || market === 'DUBAI') {
      map.current?.jumpTo(marketView[market]);
    }
  }, [ready, market, selected]);

  useEffect(() => {
  const instance = map.current;

  if (!ready || !instance || selected?.longitude == null || selected?.latitude == null) {
    return;
  }

  instance.jumpTo({
    center: [selected.longitude, selected.latitude],
    zoom: Math.max(17, instance.getZoom()),
  });
}, [ready, selected]);

  function searchArea() {
    const bounds = map.current?.getBounds();
    if (!bounds) return;

    const west = Math.max(-180, bounds.getWest());
    const south = Math.max(-90, bounds.getSouth());
    const east = Math.min(180, bounds.getEast());
    const north = Math.min(90, bounds.getNorth());

    if (west >= east || south >= north) {
      setError('Focus Doha or Dubai, then search the map area.');
      return;
    }

    setError('');
    applyBounds([west, south, east, north].join(','));
  }

  return (
    <div className="kma-map-panel">
      {error && <p className="kma-map-message" role="status">{error}</p>}
      {!basemap && (
        <p className="kma-map-message">Basemap pending. Saved pins appear on a plain map.</p>
      )}

      <div ref={host} className="kma-map" aria-label="Property map" />

      <div className="kma-map-actions">
        <button type="button" className="kma-button" disabled={!ready} onClick={searchArea}>
          Search this map area
        </button>

        {markets.filter(place => !market || market === place).map(place => (
          <button
            key={place}
            type="button"
            className="kma-button"
            disabled={!ready}
            onClick={() => map.current?.jumpTo(marketView[place])}
          >
            Focus {place === 'QATAR' ? 'Doha' : 'Dubai'}
          </button>
        ))}
      </div>

      <p className="kma-map-legend">Navy · Verified pin &nbsp; Gold · Approximate pin</p>
    </div>
  );
}