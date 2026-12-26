'use client';

import L from 'leaflet';
import { useEffect, useRef } from 'react';
import type { Listing } from './api';

export default function TenantMap({rows, selected, choose}:{
  rows: Listing[]; selected: string; choose:(id:string)=>void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef(new Map<string,L.CircleMarker>());

  useEffect(() => {
    if (!element.current) return;
    const instance = L.map(element.current, { scrollWheelZoom:false }).setView([25.25,53.5],7);
    map.current = instance;
    const url = process.env.NEXT_PUBLIC_MAP_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    if (url) {
      L.tileLayer(url, {
        attribution: process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ?? '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(instance);
    }
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(element.current);
    return () => { observer.disconnect(); instance.remove(); map.current=null; };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const layer = L.layerGroup().addTo(instance);
    const pins = new Map<string,L.CircleMarker>();
    for (const row of rows) {
      const title = document.createElement('span');
      title.textContent = row.title;
      const pin = L.circleMarker([row.latitude,row.longitude], { radius:9,color:'#fff',weight:2,fillColor:'#152945',fillOpacity:1 })
        .bindTooltip(title).on('click', () => choose(row.id)).addTo(layer);
      pins.set(row.id,pin);
    }
    markers.current=pins;
    if (rows.length) instance.fitBounds(rows.map(row=>[row.latitude,row.longitude]),{padding:[38,38],maxZoom:13});
    return () => { layer.remove(); };
  }, [rows,choose]);

  useEffect(() => {
    for (const [id, pin] of markers.current) pin.setStyle({fillColor:id===selected?'#a7752f':'#152945'});
    const pin = markers.current.get(selected);
    if (pin) { pin.bringToFront(); pin.openTooltip(); }
  }, [selected,rows]);

  return <div className="tn-map" ref={element} role="region" aria-label="Map of available homes" />;
}
