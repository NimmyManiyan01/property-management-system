'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

export function HeroViewport() {
  const [source, setSource] = useState('/dubai-hero-cutout.png');
  const viewport = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  function animateTilt() {
    frame.current = requestAnimationFrame(() => {
      current.current.x += (target.current.x - current.current.x) * .04;
      current.current.y += (target.current.y - current.current.y) * .04;
      viewport.current?.style.setProperty('--hero-tilt-x', `${current.current.x.toFixed(2)}deg`);
      viewport.current?.style.setProperty('--hero-tilt-y', `${current.current.y.toFixed(2)}deg`);
      const moving = Math.abs(target.current.x - current.current.x) > .02 || Math.abs(target.current.y - current.current.y) > .02;
      frame.current = moving ? null : null;
      if (moving) animateTilt();
    });
  }

  function move(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
      viewport.current?.style.setProperty('--hero-light-x', `${((event.clientX - rect.left) / rect.width * 100).toFixed(1)}%`);
      viewport.current?.style.setProperty('--hero-light-y', `${((event.clientY - rect.top) / rect.height * 100).toFixed(1)}%`);
      target.current.x = ((event.clientY - rect.top) / rect.height - .5) * -15;
      target.current.y = ((event.clientX - rect.left) / rect.width - .5) * 30;
    if (frame.current === null) animateTilt();
  }

  function reset() {
    target.current.x = 0;
    target.current.y = 0;
    if (frame.current === null) animateTilt();
  }

  return (
    <div
      ref={viewport}
      className="hero-viewport hero-image-viewport"
      aria-label="Dubai property operations visualization"
      onPointerMove={move}
      onPointerLeave={reset}
    >
      <Image
        className="hero-city-image"
        src={source}
        alt="Dubai city property operations visualization"
        fill
        priority
        quality={100}
        sizes="(max-width: 780px) 100vw, 58vw"
        onError={() => setSource('/doha.webp')}
      />
      <span className="hero-person" aria-hidden="true"><i /></span>
    </div>
  );
}
