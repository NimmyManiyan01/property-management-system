'use client';

import { useEffect, useRef } from 'react';

const PHOTO = '/dubai-balcony-sunset.webp';
const DEPTH = '/dubai-balcony-sunset-depth.webp';
/** Horizontal crop focus on narrow screens; keep in step with `background-position` in landing-stage.css. */
const FOCUS_X = 0.7;

const vertexSource = `
attribute vec2 p;
varying vec2 v;
void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

// Shifts each pixel by its depth, so near towers move more than the skyline and sky.
const fragmentSource = `
precision highp float;
varying vec2 v;
uniform sampler2D photo, depth;
uniform vec2 scale, bias, tilt;
uniform float push;
const vec2 vanish = vec2(.72, .6);
void main() {
  vec2 uv = v * scale + bias;
  vec2 s = uv;
  for (int i = 0; i < 6; i++) {
    float d = texture2D(depth, s).r;
    s = vanish + (uv - vanish) / (1.035 + push * d) - tilt * (d - .25);
  }
  gl_FragColor = vec4(texture2D(photo, s).rgb, 1.);
}`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function createScene(canvas: HTMLCanvasElement, photo: HTMLImageElement, depth: HTMLImageElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  [photo, depth].forEach((image, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  });
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(uniform('photo'), 0);
  gl.uniform1i(uniform('depth'), 1);
  const scale = uniform('scale');
  const bias = uniform('bias');
  const tilt = uniform('tilt');
  const push = uniform('push');

  return {
    resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      // Same crop as `background-size: cover`, aligned to the top.
      const relative = (canvas.width / canvas.height) / (photo.width / photo.height);
      const x = Math.min(1, relative);
      gl.uniform2f(scale, x, Math.min(1, 1 / relative));
      gl.uniform2f(bias, (1 - x) * FOCUS_X, 0);
    },
    draw(x: number, y: number, depthPush: number) {
      gl.uniform2f(tilt, x * 0.01, y * 0.006);
      gl.uniform1f(push, depthPush * 0.1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

/** Skyline behind the first slide; it scrolls away with it. The plain photo shows whenever WebGL or motion is unavailable. */
export function LandingBackdrop() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = layer.current;
    const stage = element?.closest('.landing-opening');
    if (!element || !stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let cleanup = () => {};

    Promise.all([loadImage(PHOTO), loadImage(DEPTH)]).then(([photo, depth]) => {
      if (cancelled) return;
      // Created per mount: a canvas cannot be reused once its context is released.
      const canvas = document.createElement('canvas');
      element.prepend(canvas);
      const scene = createScene(canvas, photo, depth);
      if (!scene) {
        canvas.remove();
        return;
      }

      const target = { x: 0, y: 0, push: 0 };
      const current = { x: 0, y: 0, push: 0 };
      let frame = 0;

      const tick = () => {
        frame = 0;
        let moving = false;
        for (const key of ['x', 'y', 'push'] as const) {
          const delta = target[key] - current[key];
          if (Math.abs(delta) > 0.001) moving = true;
          current[key] = moving ? current[key] + delta * 0.08 : target[key];
        }
        scene.draw(current.x, current.y, current.push);
        if (moving) frame = requestAnimationFrame(tick);
      };
      const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

      const onScroll = () => {
        const rect = stage.getBoundingClientRect();
        if (rect.bottom < 0) return;
        // Push into the city as the slide leaves.
        target.push = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
        wake();
      };
      const onPointer = (event: PointerEvent) => {
        if (event.pointerType === 'touch' || stage.getBoundingClientRect().bottom < 0) return;
        target.x = (event.clientX / window.innerWidth) * 2 - 1;
        target.y = (event.clientY / window.innerHeight) * 2 - 1;
        wake();
      };
      const onLost = (event: Event) => {
        event.preventDefault();
        canvas.remove();
      };

      const observer = new ResizeObserver(() => {
        scene.resize();
        scene.draw(current.x, current.y, current.push);
        onScroll();
      });
      observer.observe(canvas);
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('pointermove', onPointer, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);

      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('pointermove', onPointer);
        canvas.removeEventListener('webglcontextlost', onLost);
        scene.dispose();
        canvas.remove();
      };
    }).catch(() => { /* The CSS photo stays in place. */ });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return <div className="landing-backdrop-track" aria-hidden="true"><div ref={layer} className="landing-backdrop" /></div>;
}
