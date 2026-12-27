import { CanvasTexture, NoColorSpace, RepeatWrapping } from 'three';

export const ABS_IMPERFECTION_CONFIG = {
  smudgeStrength: 0.42,
  scratchCount: 95,
  bumpScale: 0.0032,
  baseRoughness: 0.44,
  clearcoatRoughness: 0.36,
};

const SIZE = 512;
const TAU = Math.PI * 2;
const FINGERPRINTS = [
  [87, 99, 61, 37, -0.58],
  [294, 76, 73, 45, 0.34],
  [218, 248, 76, 50, -0.83],
  [422, 289, 61, 36, 0.63],
  [119, 414, 67, 42, 0.22],
] as const;

interface AbsImperfectionMaps {
  roughnessMap: CanvasTexture | null;
  bumpMap: CanvasTexture | null;
}

const EMPTY_MAPS: AbsImperfectionMaps = { roughnessMap: null, bumpMap: null };
let maps: AbsImperfectionMaps | undefined;

function drawRoughness(context: CanvasRenderingContext2D) {
  const image = context.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE * TAU;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE * TAU;
      const gray = 112 + 2 * Math.sin(3 * u + 5 * v) + 2 * Math.cos(7 * u - 4 * v)
        + Math.sin(13 * u + 11 * v) + Math.cos(19 * u - 17 * v);
      const offset = (y * SIZE + x) * 4;
      image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = gray;
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  const { smudgeStrength } = ABS_IMPERFECTION_CONFIG;
  for (const [x, y, width, height, angle] of FINGERPRINTS) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.scale(1, height / width);

    const oil = context.createRadialGradient(-width * 0.13, width * 0.08, 0, 0, 0, width);
    oil.addColorStop(0, `rgba(255, 255, 255, ${smudgeStrength})`);
    oil.addColorStop(0.55, `rgba(255, 255, 255, ${smudgeStrength * 0.55})`);
    oil.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = oil;
    context.fillRect(-width, -width, width * 2, width * 2);

    context.strokeStyle = '#fff';
    context.lineWidth = 1.3;
    context.lineCap = 'round';
    for (let radius = 6; radius < width * 0.92; radius += 4.1) {
      const falloff = 1 - radius / width;
      context.globalAlpha = smudgeStrength * 1.5 * falloff ** 0.8;
      context.beginPath();
      const sweep = 4.65 + 0.44 * Math.sin(radius * 0.24);
      const start = -0.75 + Math.sin(radius * 0.19) * 0.36;
      context.ellipse(-width * 0.12 + radius * 0.09, radius * 0.09,
        radius, radius * 0.94, radius * 0.004, start, start + sweep);
      context.stroke();
    }
    context.restore();
  }
}

function drawScratches(context: CanvasRenderingContext2D) {
  let seed = 0x3f96a2bd;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  context.fillStyle = '#808080';
  context.fillRect(0, 0, SIZE, SIZE);
  context.lineCap = 'round';
  for (let index = 0; index < ABS_IMPERFECTION_CONFIG.scratchCount; index++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const angle = random() * TAU;
    const length = 5 + random() * 24;
    const curve = index % 3 === 0 ? (random() - 0.5) * length * 0.45 : 0;
    const opacity = 0.08 + random() * 0.15;
    const margin = length + 2;
    const xs = [x];
    const ys = [y];
    if (x < margin) xs.push(x + SIZE);
    if (x > SIZE - margin) xs.push(x - SIZE);
    if (y < margin) ys.push(y + SIZE);
    if (y > SIZE - margin) ys.push(y - SIZE);

    context.lineWidth = 0.5 + random() * 0.7;
    for (const tileX of xs) {
      for (const tileY of ys) {
        context.save();
        context.translate(tileX, tileY);
        context.rotate(angle);
        const groove = context.createLinearGradient(0, 0, length, 0);
        groove.addColorStop(0, 'rgba(0, 0, 0, 0)');
        groove.addColorStop(0.4, `rgba(0, 0, 0, ${opacity})`);
        groove.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.strokeStyle = groove;
        context.beginPath();
        context.moveTo(0, 0);
        context.quadraticCurveTo(length * 0.5, curve, length, 0);
        context.stroke();
        context.restore();
      }
    }
  }
}

function createMap(draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) return null;

  draw(context);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = NoColorSpace;
  texture.repeat.set(1, 1);
  return texture;
}

export function getAbsImperfectionMaps(): AbsImperfectionMaps {
  if (typeof document === 'undefined') return EMPTY_MAPS;
  return maps ??= {
    roughnessMap: createMap(drawRoughness),
    bumpMap: createMap(drawScratches),
  };
}
