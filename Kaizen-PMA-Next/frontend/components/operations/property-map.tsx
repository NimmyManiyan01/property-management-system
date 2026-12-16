'use client';

import { useEffect, useRef, useState } from 'react';
import * as maplibre from 'maplibre-gl';
import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { Protocol } from 'pmtiles';
import type { Market, Property } from './model';
import 'maplibre-gl/dist/maplibre-gl.css';

const hostedStyle = process.env.NEXT_PUBLIC_KAIZEN_MAP_STYLE_URL;

const fallbackStyle: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'base', type: 'background', paint: { 'background-color': '#e2ebee' } }],
};

const presets = {
  ALL: { label: 'Gulf overview', center: [53.35, 25.25] as [number, number], zoom: 5.65 },
  QATAR: { label: 'Doha / Lusail', center: [51.531, 25.365] as [number, number], zoom: 10.9 },
  DUBAI: { label: 'Dubai Marina / Downtown', center: [55.207, 25.13] as [number, number], zoom: 10.7 },
};

type Props = {
  rows: Property[];
  selected: number | null;
  market: Market | null;
  onSelect: (id: number) => void;
  onBounds: (bounds: string) => void;
};

// GeoJSON expects longitude first. Properties without coordinates stay in the list.
function features(rows: Property[]) {
  return {
    type: 'FeatureCollection' as const,
    features: rows.filter(p => p.longitude !== null && p.latitude !== null).map(p => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [p.longitude!, p.latitude!] },
      properties: { id: p.id, quality: p.locationQuality },
    })),
  };
}

export default function PropertyMap({ rows, selected, market, onSelect, onBounds }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap>(null);
  const initialRows = useRef(rows);
  const initialView = useRef(presets[market ?? 'ALL']);
  const selectRef = useRef(onSelect);
  const boundsRef = useRef(onBounds);
  const [initialised, setInitialised] = useState(false);
  const [warning, setWarning] = useState(hostedStyle
    ? ''
    : 'Basemap URL is missing. Verified and approximate pins can still be reviewed.');

  useEffect(() => {
    selectRef.current = onSelect;
    boundsRef.current = onBounds;
  }, [onSelect, onBounds]);

  useEffect(() => {
    if (!host.current) return;
    const protocol = new Protocol();
    maplibre.addProtocol('pmtiles', protocol.tile);
    let activeMap: MapLibreMap | undefined;

    try {
      // Next.js emits the worker under /_next/static/media through the gateway.
      maplibre.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

      const instance = new maplibre.Map({
        container: host.current,
        style: hostedStyle || fallbackStyle,
        center: initialView.current.center,
        zoom: initialView.current.zoom,
        minZoom: 3,
        renderWorldCopies: false,
        attributionControl: { compact: true },
      });

      activeMap = instance;
      map.current = instance;
      instance.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');

      instance.on('style.load', () => {
        instance.addSource('kaizen-properties', {
          type: 'geojson',
          data: features(initialRows.current),
          cluster: true,
          clusterRadius: 45,
        });

        instance.addLayer({
          id: 'kaizen-clusters',
          type: 'circle',
          source: 'kaizen-properties',
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': '#173b61',
            'circle-radius': ['step', ['get', 'point_count'], 14, 10, 20, 35, 26],
            'circle-stroke-width': 2,
            'circle-stroke-color': '#fff',
          },
        });

        instance.addLayer({
          id: 'kaizen-pins',
          type: 'circle',
          source: 'kaizen-properties',
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-color': ['match', ['get', 'quality'], 'VERIFIED', '#153c65', '#92651c'],
            'circle-radius': 9,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#fff',
          },
        });

        instance.addLayer({
          id: 'kaizen-selected',
          type: 'circle',
          source: 'kaizen-properties',
          filter: ['==', ['get', 'id'], -1],
          paint: {
            'circle-radius': 14,
            'circle-opacity': 0,
            'circle-stroke-width': 3,
            'circle-stroke-color': '#152d4c',
          },
        });

        setInitialised(true);
      });

      instance.on('click', 'kaizen-pins', event => {
        const id = event.features?.[0].properties?.id;
        if (id != null) selectRef.current(Number(id));
      });

      instance.on('click', 'kaizen-clusters', async event => {
        const cluster = event.features?.[0];
        const source = instance.getSource<GeoJSONSource>('kaizen-properties');
        if (!cluster || cluster.geometry.type !== 'Point' || !source) return;

        try {
          const zoom = await source.getClusterExpansionZoom(cluster.properties.cluster_id);
          if (map.current !== instance) return;
          const [longitude, latitude] = cluster.geometry.coordinates;
          instance.easeTo({ center: [longitude, latitude], zoom });
        } catch {
          // Changing the filters can remove a cluster during expansion.
        }
      });

      instance.on('error', () => {
        setWarning('A map layer could not load. The property list and filters are available.');
      });

      return () => {
        instance.remove();
        map.current = null;
        maplibre.removeProtocol('pmtiles');
      };
    } catch {
      map.current = null;
      activeMap?.remove();
      maplibre.removeProtocol('pmtiles');
      setWarning('Map rendering is unavailable on this device. Use the property list.');
    }
  }, []);

  useEffect(() => {
    if (initialised) {
      map.current?.getSource<GeoJSONSource>('kaizen-properties')?.setData(features(rows));
    }
  }, [rows, initialised]);

  const selectedProperty = rows.find(row => row.id === selected);
  const longitude = selectedProperty?.longitude;
  const latitude = selectedProperty?.latitude;

  useEffect(() => {
    const instance = map.current;
    if (!initialised || !instance) return;

    instance.setFilter('kaizen-selected', ['==', ['get', 'id'], selected ?? -1]);
    if (longitude != null && latitude != null) {
      instance.easeTo({ center: [longitude, latitude], zoom: Math.max(13, instance.getZoom()) });
    }
  }, [selected, longitude, latitude, initialised]);

  function searchBounds() {
    const bounds = map.current?.getBounds();
    if (!bounds) return;

    const parts = [
      Math.max(-180, bounds.getWest()),
      Math.max(-90, bounds.getSouth()),
      Math.min(180, bounds.getEast()),
      Math.min(90, bounds.getNorth()),
    ];
    boundsRef.current(parts.map(value => value.toFixed(6)).join(','));
  }

  return (
    <div className="portfolio-map-surface">
      <div className="portfolio-map-toolbar" role="group" aria-label="Map view shortcuts">
        {(Object.keys(presets) as (keyof typeof presets)[]).map(key => (
          <button key={key} type="button" disabled={!initialised}
            onClick={() => map.current?.easeTo(presets[key])}>
            {presets[key].label}
          </button>
        ))}
        <button type="button" disabled={!initialised} onClick={searchBounds}>Search this area</button>
      </div>

      <div ref={host} className="portfolio-map-canvas" aria-label="Map of filtered properties" />
      <p className="portfolio-map-legend"><span><i /> Verified</span><span><i /> Approximate</span></p>
      {warning && <p className="portfolio-map-warning" role="status">{warning}</p>}
    </div>
  );
}