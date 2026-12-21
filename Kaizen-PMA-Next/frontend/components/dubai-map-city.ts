import * as THREE from 'three';
import { MAP_H, MAP_W, burj, clusters, districts, palm, palmFronds, parks } from './dubai-map-data';
import { createPlots, drawFacade, random, type Footprint, type Point } from './dubai-map-texture';

/** Plan pixels to scene units. */
export const world = ([x, y]: Point) => [(x - MAP_W / 2) / 100, (y - MAP_H / 2) / 100] as const;

type Block = Footprint & { base: number; color: string; kind: 'glass' | 'stone' };

const stoneColors = ['#ddd3c2', '#ebe5da', '#c9bca6', '#d6cbb8', '#b9ad9a', '#f1eee8', '#c7c3bc'];
const glassColors = ['#c9dbe4', '#a9c2cf', '#dfe8ea', '#b7c8c9', '#d8cdb8', '#93b0c2'];

function inside([x, y]: Point, outline: readonly Point[]) {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [xi, yi] = outline[i], [xj, yj] = outline[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Fills each district block by block, lined up with its streets. Towers gather around the clusters. */
export function planCity() {
  const take = createPlots();
  const next = random(21);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)];
  const blocks: Block[] = [];
  take(burj[0], burj[1], 48, 48, 0); // room for the Burj Khalifa

  districts.forEach(([outline, degrees, size]) => {
    const angle = (degrees * Math.PI) / 180, cos = Math.cos(angle), sin = Math.sin(angle);
    const [ox, oy] = outline[0];
    // Same origin and spacing as the streets drawn on the ground.
    for (let i = -1400; i < 1400; i += size) {
      for (let j = -1400; j < 1400; j += size) {
        for (const half of [0.26, 0.74]) {
          const u = (i + size * half) * 1.7, v = j + size / 2;
          const x = ox + u * cos - v * sin, y = oy + u * sin + v * cos;
          if (x < 0 || y < 0 || x > MAP_W || y > MAP_H || !inside([x, y], outline)) continue;
          const pull = clusters.reduce((best, [cx, cy, radius, peak]) => Math.max(best, peak * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (radius * radius))), 0);
          const tower = next() < pull * 1.05;
          if (!tower && next() > 0.86) continue;
          const w = size * (tower ? 0.52 + next() * 0.14 : 0.44 + next() * 0.24), d = size * (tower ? 0.52 + next() * 0.14 : 0.48 + next() * 0.24);
          if (!take(x, y, w, d, angle)) continue;
          if (!tower) {
            blocks.push({ x, y, w, d, angle, base: 0, height: 0.035 + next() * 0.055 + pull * 0.12, color: pick(stoneColors), kind: 'stone' });
            continue;
          }
          const height = 0.2 + pull * (0.35 + next() * 0.7), kind = next() > 0.42 ? 'glass' : 'stone';
          const color = pick(kind === 'glass' ? glassColors : stoneColors);
          blocks.push({ x, y, w: w * 1.22, d: d * 1.22, angle, base: 0, height: 0.06, color: '#d9ccb4', kind: 'stone' });
          blocks.push({ x, y, w, d, angle, base: 0, height, color, kind });
          if (height > 0.45 && next() > 0.3) {
            const crown = height * (0.08 + next() * 0.1);
            blocks.push({ x, y, w: w * 0.66, d: d * 0.66, angle, base: height, height: crown, color, kind });
            if (next() > 0.45) blocks.push({ x, y, w: 0.9, d: 0.9, angle, base: height + crown, height: 0.14, color: '#d5d9dc', kind: 'stone' });
          }
        }
      }
    }
  });

  // Villas along the palm fronds
  palmFronds.forEach(([a, b, d]) => {
    for (let t = 0.22; t < 1; t += 0.13) {
      const s = 1 - t;
      const x = s * s * a[0] + 2 * s * t * b[0] + t * t * d[0], y = s * s * a[1] + 2 * s * t * b[1] + t * t * d[1];
      const angle = Math.atan2(2 * s * (b[1] - a[1]) + 2 * t * (d[1] - b[1]), 2 * s * (b[0] - a[0]) + 2 * t * (d[0] - b[0]));
      blocks.push({ x, y, w: 5, d: 3.6, angle, base: 0, height: 0.035, color: pick(stoneColors), kind: 'stone' });
    }
  });
  for (let y = palm.y + 44; y < palm.y + 112; y += 11) {
    for (const side of [-7, 7]) blocks.push({ x: palm.x + side, y, w: 6.5, d: 7, angle: 0, base: 0, height: 0.12 + next() * 0.14, color: pick(stoneColors), kind: 'stone' });
  }
  return blocks;
}

/** Repeats the facade per floor and bay, whatever size each building is. */
function facade(kind: 'glass' | 'stone') {
  const { wall, glow } = drawFacade(kind, kind === 'glass' ? 4 : 9);
  const texture = (source: HTMLCanvasElement) => {
    const result = new THREE.CanvasTexture(source);
    result.wrapS = result.wrapT = THREE.RepeatWrapping;
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = 8;
    return result;
  };
  const material = new THREE.MeshStandardMaterial({
    map: texture(wall), emissiveMap: texture(glow), emissive: '#ffb867', emissiveIntensity: 0.4,
    metalness: kind === 'glass' ? 0.3 : 0, roughness: kind === 'glass' ? 0.24 : 0.82,
  });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 blockSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec2 repeats = max(vec2(1.), floor(vec2(abs(normal.x) > .5 ? blockSize.z : blockSize.x, blockSize.y) / vec2(.034, .042) + .5)) / 4.;
        vMapUv = uv * repeats;
        vEmissiveMapUv = vMapUv + floor(instanceMatrix[3].xz * 40.) * .25;
      #endif`);
  };
  return material;
}

/** Everything standing on the ground. */
export function buildCity(blocks: readonly Block[]) {
  const city = new THREE.Group();
  const roof = new THREE.MeshStandardMaterial({ color: '#cfc8bb', roughness: 0.92 });
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), color = new THREE.Color();

  const instances = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], count: number) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.castShadow = mesh.receiveShadow = true;
    city.add(mesh);
    return mesh;
  };
  for (const kind of ['glass', 'stone'] as const) {
    const list = blocks.filter(block => block.kind === kind);
    const side = facade(kind);
    const mesh = instances(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), [side, side, roof, roof, side, side], list.length);
    list.forEach(({ x, y, w, d, angle, base, height, color: tint }, i) => {
      const [wx, wz] = world([x, y]);
      mesh.setMatrixAt(i, matrix.compose(new THREE.Vector3(wx, base + 0.01, wz), turn.setFromAxisAngle(up, -angle), new THREE.Vector3(w / 100, height, d / 100)));
      mesh.setColorAt(i, color.set(tint));
    });
  }

  // Trees in the parks and along the palm trunk
  const next = random(33);
  const trees: Point[] = [];
  parks.forEach(outline => {
    const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    for (let i = 0; i < ((x1 - x0) * (y1 - y0)) / 62; i++) {
      const spot: Point = [x0 + next() * (x1 - x0), y0 + next() * (y1 - y0)];
      if (inside(spot, outline)) trees.push(spot);
    }
  });
  for (let y = palm.y - 62; y < palm.y + 40; y += 6) trees.push([palm.x - 4, y], [palm.x + 4, y]);
  const forest = instances(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 1 }), trees.length);
  trees.forEach((spot, i) => {
    const [x, z] = world(spot), size = 0.02 + next() * 0.02;
    forest.setMatrixAt(i, matrix.makeScale(size, size * 1.15, size).setPosition(x, 0.01 + size, z));
    forest.setColorAt(i, color.setHSL(0.24 + next() * 0.07, 0.26, 0.13 + next() * 0.08));
  });

  // Landmarks
  const steel = new THREE.MeshStandardMaterial({ color: '#c4d3dc', metalness: 0.7, roughness: 0.24 });
  const white = new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.5, side: THREE.DoubleSide });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, at: Point, y = 0, turnY = 0, parent: THREE.Object3D = city) => {
    const mesh = new THREE.Mesh(geometry, material);
    const [x, z] = world(at);
    mesh.position.set(x, y + 0.01, z);
    mesh.rotation.y = turnY;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const column = (radiusTop: number, radius: number, height: number, sides = 20) => new THREE.CylinderGeometry(radiusTop, radius, height, sides).translate(0, height / 2, 0);

  // Burj Khalifa: three wings that step back in a spiral around the core
  for (let wing = 0; wing < 3; wing++) {
    const angle = (wing * Math.PI * 2) / 3 + 0.4;
    for (let step = 0; step < 6; step++) {
      const reach = 17 - step * 2.7;
      add(column(0.034, 0.036, 0.34 + (step * 3 + wing) * 0.095), steel, [burj[0] + Math.cos(angle) * reach, burj[1] + Math.sin(angle) * reach]);
    }
  }
  add(column(0.036, 0.055, 2.1), steel, burj);
  add(column(0.014, 0.03, 0.34), steel, burj, 2.1);
  add(column(0.002, 0.009, 0.3), steel, burj, 2.44);

  // Burj Al Arab: the sail
  const sail = new THREE.Shape();
  sail.moveTo(0, 0);
  sail.lineTo(0, 0.78);
  sail.bezierCurveTo(0.2, 0.66, 0.3, 0.36, 0.3, 0);
  sail.closePath();
  add(new THREE.ExtrudeGeometry(sail, { depth: 0.09, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.03, bevelSegments: 3 }).translate(-0.14, 0, -0.045), white, [640, 392], 0, 0.9);
  add(column(0.004, 0.008, 0.95), steel, [631, 403]);

  // Emirates Towers
  for (const [at, height] of [[[1236, 462], 0.72], [[1256, 474], 0.6]] as const) {
    add(column(0.062, 0.062, height, 3), steel, at, 0, 0.5);
    add(column(0.002, 0.062, 0.16, 3), steel, at, height, 0.5);
  }

  // Twisted tower in the marina
  for (let i = 0; i < 22; i++) add(new THREE.BoxGeometry(0.105, 0.043, 0.085).translate(0, 0.0215, 0), i % 2 ? white : steel, [318, 474], i * 0.045, i * 0.072);

  // Ain Dubai wheel
  const wheel = new THREE.Group();
  const [wheelX, wheelZ] = world([222, 416]);
  wheel.position.set(wheelX, 0.33, wheelZ);
  wheel.rotation.y = 0.25;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.013, 8, 48), white);
  ring.castShadow = true;
  wheel.add(ring);
  for (let i = 0; i < 12; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.56, 4), white);
    spoke.rotation.z = (i * Math.PI) / 12;
    wheel.add(spoke);
  }
  for (const [x, z] of [[-0.13, -0.09], [0.13, -0.09], [-0.13, 0.09], [0.13, 0.09]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, Math.hypot(x, z, 0.33), 6), white);
    leg.position.set(x / 2, -0.165, z / 2);
    leg.quaternion.setFromUnitVectors(up, new THREE.Vector3(-x, 0.33, -z).normalize());
    leg.castShadow = true;
    wheel.add(leg);
  }
  city.add(wheel);

  // Atlantis, at the top of the crescent
  const coral = new THREE.MeshStandardMaterial({ color: '#e2b793', roughness: 0.75 });
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(0.2, 0.17, 0.07).translate(0, 0.085, 0), coral, [palm.x + side * 16, palm.y - 92]);
    add(new THREE.BoxGeometry(0.065, 0.27, 0.075).translate(0, 0.135, 0), coral, [palm.x + side * 6.5, palm.y - 92]);
  }
  add(new THREE.BoxGeometry(0.1, 0.07, 0.07).translate(0, 0.035, 0), coral, [palm.x, palm.y - 92], 0.2);
  return city;
}
