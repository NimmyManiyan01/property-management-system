import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCity, planCity, world } from './dubai-map-city';
import { MAP_H, MAP_W, places } from './dubai-map-data';
import { drawGloss, drawGround } from './dubai-map-texture';

const ELEVATION = 0.68;
const TURN_SECONDS = 45;

function roundedRect(width: number, height: number, radius: number) {
  const s = new THREE.Shape(), x = width / 2 - radius, y = height / 2 - radius;
  s.absarc(x, -y, radius, -Math.PI / 2, 0, false);
  s.absarc(x, y, radius, 0, Math.PI / 2, false);
  s.absarc(-x, y, radius, Math.PI / 2, Math.PI, false);
  s.absarc(-x, -y, radius, Math.PI, Math.PI * 1.5, false);
  return s;
}

export type MapScene = { dispose(): void; setSpinning(on: boolean): void };

/** Builds the turning map inside `host`; `labels` are matched to `places` by order. */
export function createMapScene(host: HTMLElement, labels: readonly HTMLElement[], options: { spinning: boolean }): MapScene {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const view = renderer.domElement;
  host.prepend(view);

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight('#b4cfea', '#544a40', 0.95));

  // Low evening sun. The city stands still and the camera circles it, so the shadows are only worked out once.
  const sun = new THREE.DirectionalLight('#ffe4c2', 2.7);
  sun.position.set(-9, 9.5, 6.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 32 });
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun);

  const board = new THREE.Group();
  scene.add(board);

  // Display base: dark stone with a fine brass line
  const slab = (width: number, depth: number, radius: number, thickness: number, top: number, material: THREE.Material, bevel = 0) => {
    const geometry = new THREE.ExtrudeGeometry(roundedRect(width, depth, radius), { depth: thickness, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 16 });
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = top - thickness;
    mesh.receiveShadow = true;
    board.add(mesh);
  };
  const stone = new THREE.MeshPhysicalMaterial({ color: '#1c2633', roughness: 0.6, specularIntensity: 0.3 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d9b36a', metalness: 0.9, roughness: 0.3 });
  slab(16.7, 10.7, 0.3, 0.3, -0.05, stone, 0.04);
  slab(16.84, 10.84, 0.33, 0.045, -0.2, brass);
  slab(16.12, 10.12, 0.05, 0.03, 0, brass);

  const blocks = planCity();
  const largest = Math.min(renderer.capabilities.maxTextureSize, 4096);
  const ground = new THREE.CanvasTexture(drawGround(Math.min(2.56, largest / MAP_W), blocks.filter(block => block.base === 0)));
  ground.colorSpace = THREE.SRGBColorSpace;
  ground.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const gloss = new THREE.CanvasTexture(drawGloss());
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(MAP_W / 100, MAP_H / 100), new THREE.MeshPhysicalMaterial({ map: ground, roughnessMap: gloss, roughness: 1, specularIntensity: 0.22 }));
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.01;
  surface.receiveShadow = true;
  board.add(surface, buildCity(blocks));

  // Pin stems; the labels themselves are HTML and always face the visitor.
  const gold = new THREE.MeshBasicMaterial({ color: '#f3cf86', toneMapped: false });
  const anchors = places.map(({ at, height }) => {
    const [x, z] = world(at);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, height, 6).translate(0, height / 2, 0), gold);
    stem.position.set(x, 0.02, z);
    board.add(stem);
    return new THREE.Vector3(x, height, z);
  });

  const camera = new THREE.PerspectiveCamera(26, 1, 1, 120);
  const reach = Math.hypot(8.45, 5.45);
  const spot = new THREE.Vector3();
  let width = 1, height = 1, distance = 30, orbit = -0.62;
  const aim = () => {
    const flat = Math.cos(ELEVATION) * distance;
    camera.position.set(Math.sin(orbit) * flat, Math.sin(ELEVATION) * distance, Math.cos(orbit) * flat);
    camera.lookAt(0, -1.75, 0); // aims low, so the near corner clears the bottom edge
    camera.updateMatrixWorld();
  };

  // Labels are placed from the front of the view backwards; each one lifts just clear of those before it.
  const lifts = places.map(() => 0);
  let boxes = labels.map(() => ({ w: 0, h: 0 }));
  let settling = false;
  const placeLabels = (ease: number) => {
    const spots = labels.map((label, i) => {
      spot.copy(anchors[i]).project(camera);
      return { i, label, x: ((spot.x + 1) / 2) * width, y: ((1 - spot.y) / 2) * height, ...boxes[i] };
    }).sort((a, b) => b.y - a.y);
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    settling = false;
    spots.forEach(({ i, label, x, y, w, h }) => {
      let target = 0;
      placed.sort((a, b) => b.y - a.y).forEach(other => {
        const near = THREE.MathUtils.clamp(1 - (Math.abs(x - other.x) - (w + other.w) / 2 - 3) / 24, 0, 1);
        const bottom = y - target, clear = other.y - other.h - 4;
        if (near && bottom > clear && bottom - h < other.y + 4) target += (bottom - clear) * near;
      });
      placed.push({ x, y: y - target, w, h });
      lifts[i] += (target - lifts[i]) * ease;
      if (Math.abs(target - lifts[i]) > 0.3) settling = true;
      label.style.transform = `translate(-50%, -100%) translate(${x}px, ${y - lifts[i]}px)`;
      label.style.setProperty('--lift', `${lifts[i]}px`);
    });
  };
  const render = (ease = 0.2) => {
    aim();
    renderer.render(scene, camera);
    placeLabels(ease);
  };
  const resize = () => {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Far enough back that the slab stays in frame at every angle.
    const halfWidth = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    distance = reach / Math.sin(halfWidth);
    camera.updateProjectionMatrix();
    boxes = labels.map(label => ({ w: label.offsetWidth, h: label.offsetHeight }));
    render(1);
  };

  let spinning = options.spinning, visible = false, frame = 0, last = 0, glide = 0, movedAt = 0;
  let dragX: number | null = null;
  const active = () => settling || spinning || dragX !== null || Math.abs(glide) > 0.02;
  const tick = (now: number) => {
    frame = 0;
    const step = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    if (dragX === null) {
      if (Math.abs(glide) > 0.02) {
        orbit -= glide * step;
        glide *= Math.exp(-3 * step);
      } else if (spinning) orbit -= (step * Math.PI * 2) / TURN_SECONDS;
    }
    render();
    wake();
  };
  const wake = () => { if (!frame && visible && !document.hidden && active()) frame = requestAnimationFrame(tick); };
  const start = () => {
    if (!frame) last = performance.now();
    wake();
  };

  const down = (event: PointerEvent) => {
    dragX = event.clientX;
    movedAt = event.timeStamp;
    glide = 0;
    view.setPointerCapture(event.pointerId);
    start();
  };
  const move = (event: PointerEvent) => {
    if (dragX === null) return;
    const turn = ((event.clientX - dragX) / width) * Math.PI * 1.3;
    orbit -= turn;
    glide = THREE.MathUtils.clamp(turn / Math.max(0.008, (event.timeStamp - movedAt) / 1000), -4, 4);
    dragX = event.clientX;
    movedAt = event.timeStamp;
  };
  const up = (event: PointerEvent) => {
    if (dragX === null) return;
    if (event.timeStamp - movedAt > 80) glide = 0;
    dragX = null;
    start();
  };
  view.addEventListener('pointerdown', down);
  view.addEventListener('pointermove', move);
  view.addEventListener('pointerup', up);
  view.addEventListener('pointercancel', up);
  document.addEventListener('visibilitychange', start);
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  labels.forEach(label => sizes.observe(label)); // names change width with the language
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  });
  seen.observe(host);

  return {
    setSpinning(on) {
      spinning = on;
      start();
    },
    dispose() {
      cancelAnimationFrame(frame);
      visible = false;
      sizes.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', start);
      scene.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        if (object instanceof THREE.InstancedMesh) object.dispose();
        ([] as THREE.Material[]).concat(object.material).forEach(material => {
          Object.values(material).forEach(value => { if (value instanceof THREE.Texture) value.dispose(); });
          material.dispose();
        });
      });
      sun.dispose();
      room.dispose();
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      view.remove();
    },
  };
}
