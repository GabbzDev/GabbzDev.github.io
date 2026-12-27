import { CanvasTexture, NoColorSpace, RepeatWrapping } from 'three';

export const ABS_IMPERFECTION_CONFIG = {
  size: 1024,
  anisotropy: 8,
  polishedGray: 54,
  oilGray: 207,
  ridgeGray: 245,
  scratchGrayMin: 170,
  scratchGrayMax: 230,
  scratchCount: 210,
  mediumScratchCount: 14,
  edgeMarkCount: 18,
  bumpScale: 0.0095,
  minifigBumpScale: 0.0075,
  baseRoughness: 0.52,
  clearcoat: 0.78,
  clearcoatRoughness: 0.65,
};

const SIZE = ABS_IMPERFECTION_CONFIG.size;
const TAU = Math.PI * 2;
const FINGERPRINTS = [
  [168, 188, 132, 83, -0.58],
  [602, 160, 145, 91, 0.34],
  [438, 496, 167, 113, -0.83],
  [854, 598, 127, 80, 0.63],
  [226, 826, 146, 93, 0.22],
  [692, 869, 131, 72, -0.34],
] as const;

interface AbsImperfectionMaps {
  roughnessMap: CanvasTexture | null;
  bumpMap: CanvasTexture | null;
}

const EMPTY_MAPS: AbsImperfectionMaps = { roughnessMap: null, bumpMap: null };
let maps: AbsImperfectionMaps | undefined;

function gray(value: number, alpha = 1) {
  return `rgba(${value}, ${value}, ${value}, ${alpha})`;
}

function drawFingerprints(context: CanvasRenderingContext2D) {
  const { oilGray, ridgeGray } = ABS_IMPERFECTION_CONFIG;
  for (const [x, y, width, height, angle] of FINGERPRINTS) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.scale(1, height / width);

    const oil = context.createRadialGradient(-width * 0.22, width * 0.12, 0, 0, 0, width);
    oil.addColorStop(0, gray(oilGray));
    oil.addColorStop(0.42, gray(oilGray, 0.85));
    oil.addColorStop(0.75, gray(oilGray - 20, 0.35));
    oil.addColorStop(1, gray(oilGray, 0));
    context.fillStyle = oil;
    context.fillRect(-width, -width, width * 2, width * 2);

    // Offset the core and leave arcs open where pressure falls off toward the fingertip.
    context.strokeStyle = gray(ridgeGray);
    context.lineCap = 'round';
    for (let radius = 10; radius < width * 0.96; radius += 7.5) {
      const t = radius / width;
      const start = -0.9 + Math.sin(radius * 0.13) * 0.21;
      const sweep = 5.18 - t * 1.35 + 0.44 * Math.sin(radius * 0.09);
      context.lineWidth = 3.4 + Math.sin(radius * 0.17) * 0.75;
      context.globalAlpha = (1 - t ** 3) * (0.88 + 0.12 * Math.cos(radius * 0.21));
      context.beginPath();
      context.ellipse(-width * 0.14 + radius * 0.12, radius * 0.09,
        radius, radius * 0.89, radius * 0.001, start, start + sweep);
      context.stroke();
    }
    context.restore();
  }
}

function drawWear(context: CanvasRenderingContext2D, bump: boolean) {
  const { scratchCount, mediumScratchCount, edgeMarkCount, scratchGrayMin, scratchGrayMax } = ABS_IMPERFECTION_CONFIG;
  let seed = 0x3f96a2bd;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  context.lineCap = 'round';
  for (let index = 0; index < scratchCount + mediumScratchCount + edgeMarkCount; index++) {
    const medium = index >= scratchCount;
    const edgeMark = index >= scratchCount + mediumScratchCount;
    const x = random() * SIZE;
    const y = edgeMark ? (index % 2 ? 1 : SIZE - 31) + random() * 30 : random() * SIZE;
    const angle = edgeMark ? (random() - 0.5) * 0.27 : random() * TAU;
    const length = medium ? 48 + random() * 82 : 9 + random() * 31;
    const curve = (random() - 0.5) * length * (medium ? 0.64 : 0.26);
    const intensity = random();
    const value = bump ? Math.round((medium ? 47 : 64) + intensity * 35)
      : Math.round(scratchGrayMin + intensity * (scratchGrayMax - scratchGrayMin));
    const margin = length + 4;
    const xs = x < margin ? [x, x + SIZE] : x > SIZE - margin ? [x, x - SIZE] : [x];
    const ys = y < margin ? [y, y + SIZE] : y > SIZE - margin ? [y, y - SIZE] : [y];

    context.lineWidth = edgeMark ? 3.5 + random() * 3 : 1.15 + random() * (medium ? 2.35 : 1.5);

    for (const tileX of xs) {
      for (const tileY of ys) {
        context.save();
        context.translate(tileX, tileY);
        context.rotate(angle);
        const segment = context.createLinearGradient(0, 0, length, 0);
        segment.addColorStop(0, gray(value, 0));
        segment.addColorStop(0.36, gray(value, edgeMark ? 0.55 : 1));
        segment.addColorStop(0.68, gray(value, edgeMark ? 0.4 : 0.92));
        segment.addColorStop(1, gray(value, 0));
        context.strokeStyle = segment;
        context.beginPath();
        context.moveTo(0, 0);
        context.quadraticCurveTo(length * 0.5, curve, length, 0);
        context.stroke();
        context.restore();
      }
    }
  }
}

function createMap(bump: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) return null;

  context.fillStyle = gray(bump ? 128 : ABS_IMPERFECTION_CONFIG.polishedGray);
  context.fillRect(0, 0, SIZE, SIZE);
  if (!bump) drawFingerprints(context);
  drawWear(context, bump);

  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = ABS_IMPERFECTION_CONFIG.anisotropy;
  return texture;
}

export function getAbsImperfectionMaps(): AbsImperfectionMaps {
  if (typeof document === 'undefined') return EMPTY_MAPS;
  return maps ??= { roughnessMap: createMap(false), bumpMap: createMap(true) };
}
