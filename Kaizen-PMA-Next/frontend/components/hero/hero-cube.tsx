import { useRef } from 'react';
import type { Mesh } from 'three';
import { useFrame } from '@react-three/fiber';

export function HeroCube() {
  const mesh = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.x += delta * 0.24;
    mesh.current.rotation.y += delta * 0.38;
  });

  return (
    <mesh ref={mesh} position={[0, 0, 0]} castShadow>
      <boxGeometry args={[1.35, 1.35, 1.35]} />
      <meshStandardMaterial color="#d4af77" metalness={0.35} roughness={0.28} />
    </mesh>
  );
}
