import { MAP_H, MAP_W, coast, districts, highways, islands, palm, palmFronds, parks, places, roads, water, worldIslands } from './dubai-map-data';

export type Point = readonly [number, number];
type Context = CanvasRenderingContext2D;

/** Repeatable random numbers, so the city looks the same on every visit. */
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth curve through the traced points. */
function curve(c: Context, line: readonly Point[]) {
  c.moveTo(line[0][0], line[0][1]);
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[Math.max(0, i - 1)], b = line[i], d = line[i + 1], e = line[Math.min(line.length - 1, i + 2)];
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
}
/** Closed outline with softened corners. */
function area(c: Context, line: readonly Point[]) {
  const n = line.length;
  const middle = (i: number) => [(line[i % n][0] + line[(i + 1) % n][0]) / 2, (line[i % n][1] + line[(i + 1) % n][1]) / 2] as const;
  c.moveTo(...middle(0));
  for (let i = 1; i <= n; i++) c.quadraticCurveTo(line[i % n][0], line[i % n][1], ...middle(i));
  c.closePath();
}
function landPath(c: Context) {
  c.beginPath();
  curve(c, coast);
  c.lineTo(MAP_W + 20, MAP_H + 20);
  c.lineTo(-20, MAP_H + 20);
  c.closePath();
}
function strokeAll(c: Context, lines: readonly (readonly Point[])[], color: string, width: number, dash: number[] = []) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.setLineDash(dash);
  c.beginPath();
  lines.forEach(line => curve(c, line));
  c.stroke();
  c.setLineDash([]);
}
function createCanvas(scale: number, read = false) {
  const element = document.createElement('canvas');
  element.width = Math.round(MAP_W * scale);
  element.height = Math.round(MAP_H * scale);
  const c = element.getContext('2d', { willReadFrequently: read })!;
  c.scale(scale, scale);
  c.lineCap = c.lineJoin = 'round';
  return { element, c };
}

/** Uneven ground: soft patches, large to small. */
function grain(c: Context, sizes: [number, number][], seed: number) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const t = tile.getContext('2d')!;
  const next = random(seed);
  sizes.forEach(([size, strength]) => {
    const pixels = t.createImageData(128, 128);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const shade = 128 + (next() - 0.5) * 255;
      pixels.data.set([shade, shade, shade, 255], i);
    }
    t.putImageData(pixels, 0, 0);
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha = strength;
    for (let x = 0; x < MAP_W; x += size * 128) for (let y = 0; y < MAP_H; y += size * 128) c.drawImage(tile, x, y, size * 128, size * 128);
  });
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
}

function palmPath(c: Context, extra: number) {
  const stroke = (width: number, draw: () => void) => {
    c.lineWidth = width + extra;
    c.beginPath();
    draw();
    c.stroke();
  };
  [[-2.95, -1.75], [-1.62, -0.28], [-0.12, 0.72], [2.42, 3.2]].forEach(([from, to]) => stroke(10, () => c.ellipse(palm.x, palm.y, 110, 92, 0, from, to)));
  palmFronds.forEach(([a, b, d]) => stroke(6.5, () => {
    c.moveTo(...a);
    c.quadraticCurveTo(...b, ...d);
  }));
  stroke(11, () => { c.moveTo(palm.x, palm.y - 66); c.lineTo(palm.x, palm.y + 60); });
  stroke(24, () => { c.moveTo(palm.x, palm.y + 56); c.lineTo(palm.x + 2, palm.y + 122); });
}

export type Footprint = { x: number; y: number; w: number; d: number; angle: number; height: number };

/** Ground colours as seen from the air. Drawn as vectors, so it stays sharp. */
export function drawGround(scale: number, footprints: readonly Footprint[]) {
  const { element, c } = createCanvas(scale);

  // Sea, with pale shallows along the beaches
  const sea = c.createLinearGradient(0, 0, 0, 480);
  sea.addColorStop(0, '#0b3049');
  sea.addColorStop(1, '#14506a');
  c.fillStyle = sea;
  c.fillRect(0, 0, MAP_W, MAP_H);
  for (let i = 0; i < 9; i++) strokeAll(c, [coast], 'rgba(92, 190, 190, .036)', 120 - i * 12);
  c.strokeStyle = 'rgba(92, 190, 190, .045)';
  for (let i = 5; i > 0; i--) palmPath(c, i * 6);
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    islands.forEach(line => area(c, line));
    c.lineWidth = 34 - i * 8;
    c.stroke();
  }
  grain(c, [[3, 0.1], [0.9, 0.09]], 3);

  // The World islands
  const next = random(7);
  for (let i = 0; i < 120; i++) {
    const angle = next() * Math.PI * 2, reach = Math.sqrt(next()) * 0.82;
    const x = worldIslands.x + Math.cos(angle) * reach * worldIslands.rx, y = worldIslands.y + Math.sin(angle) * reach * worldIslands.ry;
    const w = 3 + next() * 5, h = 2.5 + next() * 3.5, turn = next() * 3;
    c.fillStyle = 'rgba(96, 196, 194, .14)';
    c.beginPath();
    c.ellipse(x, y, w + 4, h + 4, turn, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = next() > 0.8 ? '#8d9a68' : '#bfae8c';
    c.beginPath();
    c.ellipse(x, y, w, h, turn, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = 'rgba(206, 190, 154, .8)';
  c.lineWidth = 3;
  c.setLineDash([150, 26]);
  c.beginPath();
  c.ellipse(worldIslands.x, worldIslands.y, worldIslands.rx, worldIslands.ry, 0, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);

  c.strokeStyle = '#c4b490';
  palmPath(c, 0);
  c.strokeStyle = '#8b9170';
  palmPath(c, -4.6);

  // Land: beach edge, desert, then built-up districts
  landPath(c);
  c.fillStyle = '#9c8d76';
  c.fill();
  c.save();
  landPath(c);
  c.clip();
  districts.forEach(([outline]) => {
    c.beginPath();
    area(c, outline);
    c.fillStyle = 'rgba(116, 112, 104, .7)';
    c.fill();
  });
  grain(c, [[7, 0.13], [2, 0.12], [0.6, 0.14]], 11);
  strokeAll(c, [coast], '#d2c3a2', 10);

  districts.forEach(([outline, angle, block]) => {
    c.save();
    c.beginPath();
    area(c, outline);
    c.clip();
    c.translate(outline[0][0], outline[0][1]);
    c.rotate((angle * Math.PI) / 180);
    c.strokeStyle = 'rgba(82, 80, 78, .62)';
    c.lineWidth = 1.7;
    c.beginPath();
    for (let k = -1400; k < 1400; k += block) {
      c.moveTo(k * 1.7, -1400);
      c.lineTo(k * 1.7, 1400);
      c.moveTo(-1600, k);
      c.lineTo(1600, k);
    }
    c.stroke();
    c.restore();
  });

  c.beginPath();
  parks.forEach(line => area(c, line));
  c.fillStyle = '#4c6238';
  c.fill();
  c.strokeStyle = '#6b7650';
  c.lineWidth = 2;
  c.stroke();
  c.beginPath();
  water.forEach(line => area(c, line));
  c.strokeStyle = '#cdbb95';
  c.lineWidth = 5;
  c.stroke();
  c.fillStyle = '#1c6a7e';
  c.fill();
  c.restore();
  c.beginPath();
  islands.forEach(line => area(c, line));
  c.fillStyle = '#b5a686';
  c.fill();

  // Roads: verge, asphalt, lane markings
  strokeAll(c, roads, '#8f8675', 8.4);
  strokeAll(c, roads, '#55565a', 5.6);
  strokeAll(c, roads, 'rgba(240, 236, 224, .75)', 0.7, [5, 5]);
  strokeAll(c, highways, '#938a78', 19);
  strokeAll(c, highways, '#434448', 15.5);
  strokeAll(c, highways, 'rgba(244, 240, 228, .6)', 9, [0.01, 1e5]);
  strokeAll(c, highways, 'rgba(240, 236, 224, .55)', 8.6);
  strokeAll(c, highways, '#434448', 7.6);
  strokeAll(c, highways, '#8b8a72', 1.8);

  // Traffic
  const cars = ['#f2efe8', '#f2efe8', '#d9dde0', '#2b2f36', '#a8322b', '#e8c26a'];
  highways.forEach(line => {
    for (let i = 0; i < line.length - 1; i++) {
      const [x1, y1] = line[i], [x2, y2] = line[i + 1];
      const length = Math.hypot(x2 - x1, y2 - y1), angle = Math.atan2(y2 - y1, x2 - x1);
      for (let at = 6; at < length - 6; at += 7 + next() * 16) {
        c.save();
        c.translate(x1 + (x2 - x1) * (at / length), y1 + (y2 - y1) * (at / length));
        c.rotate(angle);
        c.fillStyle = cars[Math.floor(next() * cars.length)];
        c.fillRect(-1.6, (next() > 0.5 ? 1 : -1) * (next() > 0.5 ? 2.6 : 5.7) - 0.7, 3.2, 1.5);
        c.restore();
      }
    }
  });

  // Soft contact shadows seat the buildings on the ground.
  c.fillStyle = 'rgba(30, 24, 18, .13)';
  footprints.forEach(({ x, y, w, d, angle }) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    for (let grow = 1; grow < 5; grow += 1.3) c.fillRect(-w / 2 - grow, -d / 2 - grow, w + grow * 2, d + grow * 2);
    c.restore();
  });

  places.forEach(({ at: [x, y] }) => {
    c.beginPath();
    c.arc(x, y, 15, 0, Math.PI * 2);
    c.strokeStyle = '#ffdf9a';
    c.lineWidth = 2.4;
    c.stroke();
  });
  return element;
}

/** Shine map: water is glossy, everything else is matt. */
export function drawGloss() {
  const { element, c } = createCanvas(0.64);
  c.fillStyle = 'rgb(0, 122, 0)';
  c.fillRect(0, 0, MAP_W, MAP_H);
  c.fillStyle = c.strokeStyle = 'rgb(0, 240, 0)';
  landPath(c);
  c.fill();
  c.beginPath();
  islands.forEach(line => area(c, line));
  c.fill();
  palmPath(c, 0);
  c.beginPath();
  water.forEach(line => area(c, line));
  c.fillStyle = 'rgb(0, 122, 0)';
  c.fill();
  return element;
}

/** Answers whether a building can stand somewhere: on land, clear of roads, parks, water and other buildings. */
export function createPlots() {
  const { c } = createCanvas(0.5, true);
  c.fillStyle = '#fff';
  landPath(c);
  c.fill();
  strokeAll(c, [coast], '#000', 9);
  c.fillStyle = '#000';
  c.beginPath();
  [...water, ...parks].forEach(line => area(c, line));
  c.fill();
  strokeAll(c, roads, '#000', 9);
  strokeAll(c, highways, '#000', 20);
  const stride = MAP_W / 2;
  const { data } = c.getImageData(0, 0, stride, MAP_H / 2);
  const index = (x: number, y: number) => (Math.floor(y / 2) * stride + Math.floor(x / 2)) * 4;

  /** Takes the plot when it is free. */
  return (x: number, y: number, w: number, d: number, angle: number) => {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const cells: number[] = [];
    for (let u = -1; u <= 1; u += 0.5) {
      for (let v = -1; v <= 1; v += 0.5) {
        const px = x + (u * w * cos - v * d * sin) / 2, py = y + (u * w * sin + v * d * cos) / 2;
        if (px < 10 || py < 10 || px > MAP_W - 10 || py > MAP_H - 10 || data[index(px, py)] < 200) return false;
        cells.push(index(px, py));
      }
    }
    cells.forEach(cell => { data[cell] = 0; });
    return true;
  };
}

/** One repeatable patch of facade: four bays by four floors. Returns wall colour and lit windows. */
export function drawFacade(kind: 'glass' | 'stone', seed: number) {
  const size = 128, bay = size / 4;
  const make = () => {
    const element = document.createElement('canvas');
    element.width = element.height = size;
    return { element, c: element.getContext('2d')! };
  };
  const wall = make(), glow = make();
  const next = random(seed);
  wall.c.fillStyle = kind === 'glass' ? '#c3ced4' : '#efe6d6';
  wall.c.fillRect(0, 0, size, size);
  glow.c.fillStyle = '#000';
  glow.c.fillRect(0, 0, size, size);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const inset = kind === 'glass' ? 2 : 7, top = kind === 'glass' ? 6 : 9;
      const box = [i * bay + inset, j * bay + top, bay - inset * 2, bay - top - (kind === 'glass' ? 0 : 5)] as const;
      const shade = 0.75 + next() * 0.4;
      wall.c.fillStyle = kind === 'glass' ? `rgb(${104 * shade}, ${142 * shade}, ${164 * shade})` : `rgb(${104 * shade}, ${110 * shade}, ${114 * shade})`;
      wall.c.fillRect(...box);
      if (next() > 0.8) {
        glow.c.fillStyle = '#ffc878';
        glow.c.fillRect(...box);
      }
    }
  }
  return { wall: wall.element, glow: glow.element };
}
