'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import type { Property } from './api';

export type Focus = 'GCC' | 'QATAR' | 'DUBAI';
export type Bounds = { south: number; west: number; north: number; east: number };

const positions: Record<Focus, { center: L.LatLngTuple; zoom: number }> = {
  GCC: { center: [25.35,53.3], zoom: 7 },
  QATAR: { center: [25.34,51.525], zoom: 11 },
  DUBAI: { center: [25.15,55.21], zoom: 10 },
};

type Props = {
  properties: Property[];
  active?: string;
  focus: Focus;
  reset: number;
  clustered: boolean;
  select: (id: string) => void;
  reportBounds: (bounds: Bounds) => void;
};

export default function PropertyMap({ properties, active, focus, reset, clustered, select, reportBounds }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [tileWarning,setTileWarning] = useState(false);
  const selectRef = useRef(select);
  const boundsRef = useRef(reportBounds);
  useEffect(() => { selectRef.current = select; boundsRef.current = reportBounds; }, [select,reportBounds]);

  useEffect(() => {
    if (!element.current) return;
    const instance = L.map(element.current, { maxZoom: 19, scrollWheelZoom: false }).setView(positions.GCC.center,7);
    map.current = instance;
    instance.zoomControl.setPosition('bottomright');
    const url = process.env.NEXT_PUBLIC_MAP_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    const attribution = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION
      || '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
    if (url) {
      L.tileLayer(url, { maxZoom: 19, attribution })
        .on('tileerror', () => setTileWarning(true))
        .on('tileload', () => setTileWarning(false))
        .addTo(instance);
    }
    const report = () => {
      const bounds = instance.getBounds();
      boundsRef.current({ south: bounds.getSouth(), west: bounds.getWest(), north: bounds.getNorth(), east: bounds.getEast() });
    };
    instance.on('moveend',report);
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(element.current);
    report();
    return () => { observer.disconnect(); instance.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const view = positions[focus];
    map.current?.setView(view.center,view.zoom);
  },[focus,reset]);

  useEffect(() => {
    if (!map.current) return;
    const instance = map.current;
    const layer = clustered ? L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 52,
      iconCreateFunction: cluster => L.divIcon({
        className: 'kaizen-cluster',
        html: String(cluster.getChildCount()),
        iconSize: [40,40],
      }),
    }) : L.layerGroup();
    properties.forEach(property => {
      if (!property.id || property.latitude == null || property.longitude == null) return;
      const id = property.id;
      const icon = L.divIcon({
        className: 'kaizen-pin'+(active===id ? ' selected' : ''),
        html: '<span></span>',
        iconSize: [27,27],
        iconAnchor: [13,26],
      });
      const name = document.createElement('span');
      name.textContent = property.name ?? 'Property';
      layer.addLayer(L.marker([property.latitude,property.longitude], { icon, title: name.textContent })
        .bindTooltip(name,{ direction: 'top', offset: [0,-24] }).on('click', () => selectRef.current(id)));
    });
    layer.addTo(instance);
    return () => { instance.removeLayer(layer); };
  }, [properties,active,clustered]);

  useEffect(() => {
    const selected = properties.find(property => property.id === active);
    const instance = map.current;
    if (instance && selected?.latitude != null && selected.longitude != null
        && !instance.getBounds().pad(-0.15).contains([selected.latitude,selected.longitude])) {
      instance.panTo([selected.latitude,selected.longitude]);
    }
  },[active,properties]);

  return <><div className="leaflet-root" ref={element} aria-label="Interactive property map" />
    {tileWarning && <p className="map-warning" role="status">Basemap tiles are unavailable. Select a property from the list to view its pin.</p>}</>;
}
