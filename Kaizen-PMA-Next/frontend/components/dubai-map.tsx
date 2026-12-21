'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Pause, Play } from 'lucide-react';
import { places } from './dubai-map-data';
import type { MapScene } from './dubai-map-scene';

/** Turning 3D map of Dubai. The still picture stays until the scene is ready, or if WebGL is unavailable. */
export function DubaiMap({ arabic, selected, onSelect }: { arabic: boolean; selected: string; onSelect: (id: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<MapScene | null>(null);
  const [ready, setReady] = useState(false);
  const [spinning, setSpinning] = useState(true);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let cancelled = false;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setSpinning(!still);
    // three.js is only downloaded as the visitor gets close to the map.
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      import('./dubai-map-scene').then(({ createMapScene }) => {
        if (cancelled) return;
        scene.current = createMapScene(element, [...element.querySelectorAll<HTMLElement>('.map-label')], { spinning: !still });
        setReady(true);
      }).catch(() => { /* The still picture stays. */ });
    }, { rootMargin: '600px' });
    near.observe(element);
    return () => {
      cancelled = true;
      near.disconnect();
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    };
  }, []);

  const toggle = () => {
    scene.current?.setSpinning(!spinning);
    setSpinning(!spinning);
  };
  const action = spinning ? (arabic ? 'إيقاف الدوران' : 'Pause rotation') : (arabic ? 'تشغيل الدوران' : 'Start rotation');

  return <div className={`map-3d${ready ? ' is-ready' : ''}`}>
    <div ref={host} className="map-view" role="group" aria-label={arabic ? 'خريطة ثلاثية الأبعاد لدبي توضح مواقع العقارات' : '3D map of Dubai marking the managed property locations'}>
      <Image className="map-still" src="/signature-assets/dubai-map-model.webp" alt="" width={1400} height={960} sizes="(max-width: 1100px) 100vw, 50vw" />
      {places.map(place => <button key={place.id} type="button" className="map-label" aria-pressed={selected === place.id} onClick={() => onSelect(place.id)}>{arabic ? place.ar : place.en}</button>)}
    </div>
    <button type="button" className="map-pause" hidden={!ready} onClick={toggle} aria-label={action} title={action}>{spinning ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</button>
  </div>;
}
