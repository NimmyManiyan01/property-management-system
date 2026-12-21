'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { HeroCanvasProps } from './hero-types';

const HeroScene = dynamic(() => import('./hero-scene').then(module => module.HeroScene), {
  ssr: false,
  loading: () => null,
});

function supportsWebgl() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function HeroCanvas({ onWebglFailure }: HeroCanvasProps) {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onWebglFailure();
      return;
    }
    if (!supportsWebgl()) {
      onWebglFailure();
      return;
    }
    setAvailable(true);
  }, [onWebglFailure]);

  if (!available) return null;
  return <HeroScene onWebglFailure={onWebglFailure} />;
}
