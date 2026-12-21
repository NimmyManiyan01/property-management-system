import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, AdaptiveEvents, OrbitControls } from '@react-three/drei';
import { HeroCube } from './hero-cube';
import type { HeroCanvasProps } from './hero-types';

export function HeroScene({ onWebglFailure }: HeroCanvasProps) {
  return (
    <Canvas
      className="hero-canvas"
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ fov: 35, near: 0.1, far: 100, position: [0, 0, 5] }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        if (!gl.getContext()) onWebglFailure();
      }}
      fallback={null}
    >
      <AdaptiveDpr pixelated />
      <AdaptiveEvents />
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <HeroCube />
      <OrbitControls enablePan={false} enableZoom={false} autoRotate={false} />
    </Canvas>
  );
}
