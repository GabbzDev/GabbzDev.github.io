import { CanvasTexture, NoColorSpace, RepeatWrapping } from 'three';

const SIZE = 1024;
const ANISOTROPY = 16;
const POLISHED_GRAY = 49;
const BUMP_BASE = 128;
const TAU = Math.PI * 2;
// RoundedBox uses local units for UVs. One tile spans 4.55 units, or 5.68 studs.
const PROCEDURAL_REPEAT = 0.22;

const WEAR_CLUSTERS = [
  { x: 245, y: 336, radius: 171 },
  { x: 651, y: 152, radius: 118 },
  { x: 805, y: 702, radius: 167 },
];

interface AbsImperfectionMaps {
  roughnessMap: CanvasTexture | null;
  bumpMap: CanvasTexture | null;
}

const EMPTY_MAPS: AbsImperfectionMaps = { roughnessMap: null, bumpMap: null };
let maps: { procedural: AbsImperfectionMaps; minifig: AbsImperfectionMaps } | undefined;

function gray(value: number, alpha = 1) {
  return `rgba(${value}, ${value}, ${value}, ${alpha})`;
}

function drawFingerprint(roughness: CanvasRenderingContext2D) {
  const radius = 344;
  // Repeat the same partial contact across the horizontal seam.
  for (const x of tilePositions(22, radius)) {
    roughness.save();
    roughness.translate(x, 356);
    roughness.rotate(-1.37);
    roughness.scale(1, 0.49);

    const film = roughness.createRadialGradient(-60, 30, 0, 0, 0, radius);
    film.addColorStop(0, gray(132, 0.88));
    film.addColorStop(0.24, gray(132, 0.72));
    film.addColorStop(0.58, gray(116, 0.35));
    film.addColorStop(1, gray(105, 0));
    roughness.fillStyle = film;
    roughness.fillRect(-radius, -radius, radius * 2, radius * 2);

    const ridges = roughness.createRadialGradient(-radius * 0.24, radius * 0.09, 0, 0, 0, radius);
    ridges.addColorStop(0, gray(145, 0.66));
    ridges.addColorStop(0.54, gray(135, 0.46));
    ridges.addColorStop(1, gray(105, 0));
    roughness.strokeStyle = ridges;
    for (let ridge = 15; ridge < radius; ridge += 10 + 1.4 * Math.sin(ridge * 0.09)) {
      const start = -1.55 + 0.28 * Math.sin(ridge * 0.035);
      const sweep = 4.45 - ridge / radius + 0.22 * Math.cos(ridge * 0.046);
      roughness.lineWidth = 1.15 + 0.3 * Math.cos(ridge * 0.11);
      roughness.beginPath();
      roughness.ellipse(-radius * 0.24 + ridge * 0.17, radius * 0.09 - ridge * 0.08,
        ridge, ridge * 0.9, ridge * 0.0012, start, start + sweep);
      roughness.stroke();
    }
    roughness.restore();
  }
}

function drawScuffs(roughness: CanvasRenderingContext2D, bump: CanvasRenderingContext2D) {
  const scuffs = [[386, 648, 62, -0.64], [411, 659, 38, -0.16],
    [713, 372, 47, 0.75], [701, 350, 29, 0.21], [118, 539, 37, -0.29]];
  for (const [x, y, radius, angle] of scuffs) {
    for (const context of [roughness, bump]) {
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      context.scale(1, 0.42);
      const tone = context === roughness ? 94 : 118;
      const scuff = context.createRadialGradient(-radius * 0.25, radius * 0.09, 0, 0, 0, radius);
      scuff.addColorStop(0, gray(tone, 0.32));
      scuff.addColorStop(0.5, gray(tone, 0.13));
      scuff.addColorStop(1, gray(tone, 0));
      context.fillStyle = scuff;
      context.fillRect(-radius, -radius, radius * 2, radius * 2);
      context.restore();
    }
  }
}

function tilePositions(value: number, margin: number) {
  if (value < margin) return [value, value + SIZE];
  if (value > SIZE - margin) return [value, value - SIZE];
  return [value];
}

function strokeScratch(context: CanvasRenderingContext2D, length: number, curve: number,
  width: number, grayValue: number, offset = 0) {
  const fade = context.createLinearGradient(0, 0, length, 0);
  fade.addColorStop(0, gray(grayValue, 0));
  fade.addColorStop(0.23, gray(grayValue));
  fade.addColorStop(0.71, gray(grayValue, 0.94));
  fade.addColorStop(1, gray(grayValue, 0));
  context.strokeStyle = fade;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(0, offset);
  context.quadraticCurveTo(length * 0.46, curve + offset, length, offset);
  context.stroke();
}

function drawScratches(roughness: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, random: () => number) {
  for (let index = 0; index < 440; index++) {
    let x = random() * SIZE;
    let y = random() * SIZE;
    if (random() < 0.46) {
      const cluster = WEAR_CLUSTERS[Math.floor(random() * WEAR_CLUSTERS.length)];
      const direction = random() * TAU;
      const distance = Math.sqrt(random()) * cluster.radius;
      x = cluster.x + Math.cos(direction) * distance;
      y = cluster.y + Math.sin(direction) * distance * 0.72;
    }
    const angle = random() * TAU;
    const length = random() < 0.19 ? 34 + random() * 43 : 6 + random() * 25;
    const curve = random() < 0.42 ? 0 : (random() - 0.5) * length * 0.64;
    const width = 0.5 + random() * 0.9;
    const intensity = random();
    const margin = length + 3;

    for (const tileX of tilePositions(x, margin)) {
      for (const tileY of tilePositions(y, margin)) {
        for (const context of [roughness, bump]) {
          context.save();
          context.translate(tileX, tileY);
          context.rotate(angle);
        }
        strokeScratch(roughness, length, curve, width, Math.round(185 + intensity * 55));
        strokeScratch(bump, length, curve, width * 0.72, Math.round(167 + intensity * 28), width * 0.75);
        strokeScratch(bump, length, curve, width, Math.round(83 - intensity * 38));
        roughness.restore();
        bump.restore();
      }
    }
  }
}

function drawSpecks(roughness: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, random: () => number) {
  for (let index = 0; index < 96; index++) {
    const x = 5 + random() * (SIZE - 10);
    const y = 5 + random() * (SIZE - 10);
    const angle = random() * TAU;
    const fiber = random() < 0.19;
    const size = fiber ? 4 + random() * 5 : 1 + random() * 2;
    const opacity = 0.35 + random() * 0.35;
    for (const context of [roughness, bump]) {
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      const tone = gray(context === roughness ? 194 : 158, opacity);
      context.beginPath();
      context.moveTo(-size * 0.5, 0);
      if (fiber) {
        context.quadraticCurveTo(0, -size * 0.38, size * 0.5, size * 0.18);
        context.lineWidth = 0.45;
        context.strokeStyle = tone;
        context.stroke();
      } else {
        context.lineTo(-size * 0.17, -size * 0.42);
        context.lineTo(size * 0.48, -size * 0.12);
        context.lineTo(size * 0.18, size * 0.37);
        context.closePath();
        context.fillStyle = tone;
        context.fill();
      }
      context.restore();
    }
  }

  // A few shallow pits near the contact edges.
  for (let index = 0; index < 14; index++) {
    const x = 7 + random() * (SIZE - 14);
    const y = (index % 2 ? 7 : SIZE - 40) + random() * 33;
    const radius = 0.55 + random() * 0.65;
    const pit = bump.createRadialGradient(x - 0.3, y, 0, x, y, radius + 0.7);
    pit.addColorStop(0, gray(82, 0.8));
    pit.addColorStop(0.58, gray(100, 0.76));
    pit.addColorStop(0.78, gray(149, 0.55));
    pit.addColorStop(1, gray(BUMP_BASE, 0));
    bump.fillStyle = pit;
    bump.fillRect(x - 2, y - 2, 4, 4);

    roughness.fillStyle = gray(175, 0.64);
    roughness.beginPath();
    roughness.ellipse(x, y, radius, radius * 0.64, 0.3, 0, TAU);
    roughness.fill();
  }
}

function createSurface(background: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = gray(background);
  context.fillRect(0, 0, SIZE, SIZE);
  context.lineCap = 'round';
  return context;
}

function createTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = NoColorSpace;
  texture.repeat.set(1, 1);
  texture.anisotropy = ANISOTROPY;
  return texture;
}

function createMaps() {
  const roughness = createSurface(POLISHED_GRAY);
  const bump = createSurface(BUMP_BASE);
  if (!roughness || !bump) return { procedural: EMPTY_MAPS, minifig: EMPTY_MAPS };
  let seed = 0x3f96a2bd;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  drawFingerprint(roughness);
  drawScuffs(roughness, bump);
  drawScratches(roughness, bump, random);
  drawSpecks(roughness, bump, random);
  const roughnessMap = createTexture(roughness.canvas);
  const bumpMap = createTexture(bump.canvas);
  const proceduralRoughness = roughnessMap.clone();
  const proceduralBump = bumpMap.clone();
  for (const texture of [proceduralRoughness, proceduralBump]) {
    texture.repeat.setScalar(PROCEDURAL_REPEAT);
    texture.needsUpdate = true;
  }
  return {
    minifig: { roughnessMap, bumpMap },
    procedural: { roughnessMap: proceduralRoughness, bumpMap: proceduralBump },
  };
}

export function getAbsImperfectionMaps(surface: 'procedural' | 'minifig'): AbsImperfectionMaps {
  if (typeof document === 'undefined') return EMPTY_MAPS;
  return (maps ??= createMaps())[surface];
}
