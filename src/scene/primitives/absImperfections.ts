import { CanvasTexture, NoColorSpace, RepeatWrapping } from 'three';

/**
 * Calibração do desgaste do plástico ABS.
 *
 * Todo o realismo vem exclusivamente da resposta de luz (roughnessMap,
 * clearcoatRoughnessMap e bumpMap). Nenhum mapa de cor escuro é aplicado, então
 * a saturação das cores LEGO e as estampas `material.map` da minifigura ficam
 * intactas.
 */
export const ABS_WEAR_CONFIG = {
  /** Profundidade/força dos arranhões no relevo (bumpMap). 0 = sem relevo, 1 = padrão. */
  scratchIntensity: 1,
  /** Quanto os riscos quebram o reflexo no roughnessMap. 0 = nada, 1 = risco fosco total. */
  scratchGlossBreak: 1,
  /** Força da marca de dedo macro no brilho (0 a 1). */
  fingerprintStrength: 0.6,
  /** Quantidade de micro-poeira/atrito no brilho. 0 = limpo, 1 = padrão, 2 = bem manuseado. */
  microDustAmount: 1,
  /** Rugosidade final do plástico limpo (~0.14 = ABS bem polido). */
  cleanGloss: 0.14,
  /** Escala macro do mapa nos blocos procedurais; menor = menos repetição em grade. */
  proceduralUvRepeat: 0.22,
  /** Multiplicador escalar de `roughness` no material (o mapa guarda o valor / este escalar). */
  roughnessScale: 0.92,
  /** Rugosidade final no fundo de um risco (fosco). */
  scratchRoughness: 0.78,
  /** Rugosidade final de oleosidade da digital. */
  fingerprintRoughness: 0.36,
  /** Rugosidade final dos pontinhos de poeira. */
  dustRoughness: 0.56,
};

const SIZE = 1024;
const ANISOTROPY = 16;
const BUMP_BASE = 128;
const TAU = Math.PI * 2;

const WEAR_CLUSTERS = [
  { x: 245, y: 336, radius: 171, angle: 0.5 },
  { x: 651, y: 152, radius: 118, angle: -0.7 },
  { x: 805, y: 702, radius: 167, angle: 2.2 },
  { x: 160, y: 860, radius: 130, angle: 1.3 },
];

interface AbsImperfectionMaps {
  roughnessMap: CanvasTexture | null;
  bumpMap: CanvasTexture | null;
}

const EMPTY_MAPS: AbsImperfectionMaps = { roughnessMap: null, bumpMap: null };
let maps: { procedural: AbsImperfectionMaps; minifig: AbsImperfectionMaps } | undefined;

function gray(value: number, alpha = 1) {
  const tone = Math.max(0, Math.min(255, Math.round(value)));
  return `rgba(${tone}, ${tone}, ${tone}, ${alpha})`;
}

/** Converte a rugosidade final desejada no valor de texel (o material multiplica pelo escalar). */
function texel(finalRoughness: number) {
  return Math.min(255, (finalRoughness / ABS_WEAR_CONFIG.roughnessScale) * 255);
}

function tilePositions(value: number, margin: number) {
  if (value < margin) return [value, value + SIZE];
  if (value > SIZE - margin) return [value, value - SIZE];
  return [value];
}

function drawFingerprint(roughness: CanvasRenderingContext2D) {
  const { fingerprintStrength, cleanGloss, fingerprintRoughness } = ABS_WEAR_CONFIG;
  if (fingerprintStrength <= 0) return;
  const clean = texel(cleanGloss);
  const oily = texel(fingerprintRoughness);
  // Uma única digital parcial encostada na borda direita (~55% do tile).
  const radius = 300;
  for (const x of tilePositions(SIZE - 70, radius)) {
    roughness.save();
    roughness.translate(x, 596);
    roughness.rotate(-0.46);
    roughness.scale(1, 0.8);

    const film = roughness.createRadialGradient(-30, 20, 0, 0, 0, radius);
    film.addColorStop(0, gray(clean + (oily - clean) * 0.3, 0.3 * fingerprintStrength));
    film.addColorStop(1, gray(clean, 0));
    roughness.fillStyle = film;
    roughness.fillRect(-radius, -radius, radius * 2, radius * 2);

    for (let ridge = 10; ridge < radius; ridge += 8.6 + 0.9 * Math.sin(ridge * 0.11)) {
      const fade = Math.pow(1 - ridge / radius, 0.75);
      const start = 0.35 + 0.32 * Math.sin(ridge * 0.071);
      const sweep = 4.9 - ridge / radius * 1.2 + 0.25 * Math.cos(ridge * 0.053);
      roughness.strokeStyle = gray(clean + (oily - clean) * (0.7 + 0.3 * Math.cos(ridge * 0.2)),
        0.8 * fade * fingerprintStrength);
      roughness.lineWidth = 2.6 + 0.8 * Math.sin(ridge * 0.13);
      roughness.beginPath();
      roughness.ellipse(-ridge * 0.16 + 14, ridge * 0.07, ridge, ridge * 0.86, 0.08 * Math.sin(ridge * 0.05),
        start, start + sweep);
      roughness.stroke();
    }
    roughness.restore();
  }
}

function strokeScratch(context: CanvasRenderingContext2D, length: number, curve: number,
  width: number, tone: number, offset = 0) {
  const fade = context.createLinearGradient(0, 0, length, 0);
  fade.addColorStop(0, gray(tone, 0));
  fade.addColorStop(0.2, gray(tone));
  fade.addColorStop(0.74, gray(tone, 0.95));
  fade.addColorStop(1, gray(tone, 0));
  context.strokeStyle = fade;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(0, offset);
  context.quadraticCurveTo(length * 0.46, curve + offset, length, offset);
  context.stroke();
}

function engraveScratch(roughness: CanvasRenderingContext2D, bump: CanvasRenderingContext2D,
  x: number, y: number, angle: number, length: number, curve: number, width: number, strength: number) {
  const { scratchGlossBreak, scratchIntensity, cleanGloss, scratchRoughness } = ABS_WEAR_CONFIG;
  const clean = texel(cleanGloss);
  const matte = texel(scratchRoughness);
  const rough = clean + (matte - clean) * scratchGlossBreak * (0.62 + 0.38 * strength);
  const groove = BUMP_BASE - 76 * scratchIntensity * (0.55 + 0.45 * strength);
  const lip = BUMP_BASE + 44 * scratchIntensity * (0.55 + 0.45 * strength);
  const margin = length + 6;

  for (const tileX of tilePositions(x, margin)) {
    for (const tileY of tilePositions(y, margin)) {
      for (const context of [roughness, bump]) {
        context.save();
        context.translate(tileX, tileY);
        context.rotate(angle);
      }
      strokeScratch(roughness, length, curve, width, rough);
      strokeScratch(bump, length, curve, width * 0.7, lip, width * 0.85);
      strokeScratch(bump, length, curve, width, groove);
      roughness.restore();
      bump.restore();
    }
  }
}

function drawScratches(roughness: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, random: () => number) {
  // ~318 riscos: 214 avulsos (curtos, arcos, longos finos) + 26 grupos de 4 riscos paralelos.
  for (let index = 0; index < 214; index++) {
    let x = random() * SIZE;
    let y = random() * SIZE;
    let angle = random() * TAU;
    if (random() < 0.5) {
      const cluster = WEAR_CLUSTERS[Math.floor(random() * WEAR_CLUSTERS.length)];
      const direction = random() * TAU;
      const distance = Math.sqrt(random()) * cluster.radius;
      x = cluster.x + Math.cos(direction) * distance;
      y = cluster.y + Math.sin(direction) * distance * 0.72;
      angle = cluster.angle + (random() - 0.5) * 1.1;
    }
    const kind = random();
    let length: number;
    let curve: number;
    if (kind < 0.46) {
      length = 7 + random() * 24;
      curve = 0;
    } else if (kind < 0.82) {
      length = 22 + random() * 46;
      const bend = (random() < 0.5 ? -1 : 1) * (0.22 + random() * 0.38);
      curve = bend * length;
    } else {
      length = 48 + random() * 52;
      curve = (random() - 0.5) * length * 0.25;
    }
    engraveScratch(roughness, bump, x, y, angle, length, curve, 0.8 + random() * 1.1, random());
  }

  for (let group = 0; group < 26; group++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const angle = random() * TAU;
    const length = 18 + random() * 32;
    const curve = (random() - 0.5) * length * 0.18;
    const strength = random();
    let spacing = 0;
    for (let line = 0; line < 4; line++) {
      spacing += 2.2 + random() * 2.4;
      engraveScratch(roughness, bump,
        x - Math.sin(angle) * spacing, y + Math.cos(angle) * spacing,
        angle, length * (0.75 + random() * 0.4), curve, 0.8 + random() * 0.7, strength * (0.6 + random() * 0.4));
    }
  }
}

function drawDust(roughness: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, random: () => number) {
  const { microDustAmount, cleanGloss, dustRoughness } = ABS_WEAR_CONFIG;
  if (microDustAmount <= 0) return;
  const clean = texel(cleanGloss);
  const dust = texel(dustRoughness);

  // Regiões de micro-atrito de manuseio: véu levíssimo no brilho + fios curtos no relevo.
  for (let index = 0; index < 20; index++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const radius = 42 + random() * 70;
    const angle = random() * TAU;
    for (const tileX of tilePositions(x, radius)) {
      for (const tileY of tilePositions(y, radius)) {
        roughness.save();
        roughness.translate(tileX, tileY);
        roughness.rotate(angle);
        roughness.scale(1, 0.45);
        const haze = roughness.createRadialGradient(0, 0, 0, 0, 0, radius);
        haze.addColorStop(0, gray(clean + (dust - clean) * 0.5, 0.2 * Math.min(1.5, microDustAmount)));
        haze.addColorStop(1, gray(clean, 0));
        roughness.fillStyle = haze;
        roughness.fillRect(-radius, -radius, radius * 2, radius * 2);
        roughness.restore();
      }
    }
    bump.lineCap = 'round';
    const hairs = Math.round(16 * microDustAmount);
    for (let hair = 0; hair < hairs; hair++) {
      const hx = x + (random() - 0.5) * radius * 1.6;
      const hy = y + (random() - 0.5) * radius * 0.8;
      const hairAngle = angle + (random() - 0.5) * 0.5;
      const hairLength = 3 + random() * 5;
      bump.strokeStyle = gray(BUMP_BASE + (random() < 0.5 ? -26 : 20), 0.55);
      bump.lineWidth = 0.7;
      bump.beginPath();
      bump.moveTo(hx, hy);
      bump.lineTo(hx + Math.cos(hairAngle) * hairLength, hy + Math.sin(hairAngle) * hairLength);
      bump.stroke();
    }
  }

  // Pontinhos de poeira (1–2px) e fiapos minúsculos.
  const specks = Math.round(210 * microDustAmount);
  for (let index = 0; index < specks; index++) {
    const x = 3 + random() * (SIZE - 6);
    const y = 3 + random() * (SIZE - 6);
    const fiber = random() < 0.12;
    const alpha = 0.45 + random() * 0.45;
    if (fiber) {
      const angle = random() * TAU;
      const length = 3 + random() * 4;
      for (const context of [roughness, bump]) {
        context.strokeStyle = context === roughness ? gray(dust, alpha) : gray(BUMP_BASE + 30, alpha * 0.8);
        context.lineWidth = 0.7;
        context.beginPath();
        context.moveTo(x, y);
        context.quadraticCurveTo(x + Math.cos(angle) * length * 0.5, y - length * 0.3,
          x + Math.cos(angle) * length, y + Math.sin(angle) * length * 0.5);
        context.stroke();
      }
    } else {
      const size = 1 + random() * 1;
      roughness.fillStyle = gray(dust, alpha);
      roughness.fillRect(x, y, size, size);
      bump.fillStyle = gray(BUMP_BASE + 24, alpha * 0.7);
      bump.fillRect(x, y, size, size);
    }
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
  const roughness = createSurface(texel(ABS_WEAR_CONFIG.cleanGloss));
  const bump = createSurface(BUMP_BASE);
  if (!roughness || !bump) return { procedural: EMPTY_MAPS, minifig: EMPTY_MAPS };
  let seed = 0x3f96a2bd;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  drawFingerprint(roughness);
  drawDust(roughness, bump, random);
  drawScratches(roughness, bump, random);
  // Minifigura .glb: repeat (1, 1). Blocos procedurais: instância separada com escala macro.
  const roughnessMap = createTexture(roughness.canvas);
  const bumpMap = createTexture(bump.canvas);
  const proceduralRoughness = roughnessMap.clone();
  const proceduralBump = bumpMap.clone();
  for (const texture of [proceduralRoughness, proceduralBump]) {
    texture.repeat.setScalar(ABS_WEAR_CONFIG.proceduralUvRepeat);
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
