import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace } from 'three';
import type { Texture } from 'three';

/**
 * Painel rápido de calibração do desgaste de LEGO usado (plástico ABS).
 * Edite qualquer valor abaixo com `npm run dev` aberto (Hot Reload) para ajustar a intensidade ao vivo.
 */
export const ABS_WEAR_CONTROLS = {
  masterIntensity: 1.45,       // Multiplicador geral (0 = plástico novo, 1 = usado, 1.5+ = bem gasto)
  scratchDepth: 1.35,          // Profundidade 3D dos riscos no normalMap
  scratchContrast: 1.35,       // Visibilidade dos riscos no reflexo e marcas esbranquiçadas
  fingerprintIntensity: 1.25,  // Força das digitais largas no brilho (roughness/clearcoat)
  dirtAndGrime: 1.2,           // Sujeiras finas, poeira e manchas de manuseio
  cleanPlasticGloss: 0.11,     // Brilho do ABS limpo (menor = mais espelhado)
  wornPlasticMatte: 0.94,      // Fosco nas áreas riscadas/manchadas (maior = mais contraste)
  proceduralUvRepeat: 0.22,    // Escala macro nos blocos procedurais (mantém sem repetição em grade)
} as const;

const SIZE = 1024;
const MASK = SIZE - 1;
const ANISOTROPY = 16;
const HEIGHT_BASE = 128;
const SOBEL_STRENGTH = 4.4;
const TAU = Math.PI * 2;

const WEAR_CLUSTERS = [
  { x: 238, y: 332, radius: 215 },
  { x: 668, y: 176, radius: 168 },
  { x: 792, y: 716, radius: 210 },
  { x: 310, y: 815, radius: 155 },
];

export interface AbsImperfectionMaps {
  roughnessMap: CanvasTexture | null;
  normalMap: CanvasTexture | null;
  wearColorMap: CanvasTexture | null;
}

const EMPTY_MAPS: AbsImperfectionMaps = {
  roughnessMap: null,
  normalMap: null,
  wearColorMap: null,
};

let cachedMaps: { procedural: AbsImperfectionMaps; minifig: AbsImperfectionMaps } | undefined;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function clampByte(value: number) {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function gray(value: number, alpha = 1) {
  const b = clampByte(value);
  return `rgba(${b}, ${b}, ${b}, ${clamp01(alpha)})`;
}

function rgba(r: number, g: number, b: number, alpha = 1) {
  return `rgba(${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)}, ${clamp01(alpha)})`;
}

function tilePositions(value: number, margin: number) {
  const wrapped = ((value % SIZE) + SIZE) % SIZE;
  if (wrapped < margin) return [wrapped, wrapped + SIZE];
  if (wrapped > SIZE - margin) return [wrapped, wrapped - SIZE];
  return [wrapped];
}

interface MacroFingerprintSpec {
  x: number;
  y: number;
  radius: number;
  angle: number;
  squash: number;
  ridgeStep: number;
  weight: number;
}

const MACRO_FINGERPRINTS: MacroFingerprintSpec[] = [
  // Digital parcial gigante (~70% da largura do tile) cruzando a borda sem costura
  { x: 184, y: 368, radius: 362, angle: -1.31, squash: 0.56, ridgeStep: 12.2, weight: 1.0 },
  // Segunda impressão parcial larga (~58% do tile) em outro quadrante/orientação
  { x: 742, y: 724, radius: 302, angle: 0.64, squash: 0.52, ridgeStep: 11.6, weight: 0.88 },
];

function drawMacroFingerprints(
  roughness: CanvasRenderingContext2D,
  wearColor: CanvasRenderingContext2D,
  cleanByte: number,
  matteByte: number,
) {
  const { masterIntensity, fingerprintIntensity, dirtAndGrime } = ABS_WEAR_CONTROLS;
  const printPower = fingerprintIntensity * masterIntensity;
  if (printPower <= 0.001) return;

  const span = Math.max(1, matteByte - cleanByte);
  const filmTone = cleanByte + span * clamp01(0.52 * Math.min(1.25, printPower / 1.45));
  const ridgeTone = cleanByte + span * clamp01(0.86 * Math.min(1.18, printPower / 1.35));
  const dirtPower = dirtAndGrime * masterIntensity;

  for (const spec of MACRO_FINGERPRINTS) {
    const margin = spec.radius + 24;
    const strength = spec.weight * clamp01(printPower * 0.62);
    for (const tileX of tilePositions(spec.x, margin)) {
      for (const tileY of tilePositions(spec.y, margin)) {
        roughness.save();
        roughness.translate(tileX, tileY);
        roughness.rotate(spec.angle);
        roughness.scale(1, spec.squash);

        // Halo oleoso largo que quebra o reflexo especular e o clearcoat
        const film = roughness.createRadialGradient(
          -spec.radius * 0.18,
          spec.radius * 0.08,
          spec.radius * 0.04,
          0,
          0,
          spec.radius,
        );
        film.addColorStop(0, gray(filmTone, clamp01(0.76 * strength)));
        film.addColorStop(0.34, gray(filmTone, clamp01(0.58 * strength)));
        film.addColorStop(0.68, gray(cleanByte + span * 0.34, clamp01(0.28 * strength)));
        film.addColorStop(1, gray(cleanByte, 0));
        roughness.fillStyle = film;
        roughness.fillRect(-spec.radius, -spec.radius, spec.radius * 2, spec.radius * 2);

        // Cristas concêntricas largas (1.6px–2.4px) que sobrevivem ao mipmapping
        const ridgeGradient = roughness.createRadialGradient(
          -spec.radius * 0.2,
          spec.radius * 0.07,
          0,
          0,
          0,
          spec.radius * 0.96,
        );
        ridgeGradient.addColorStop(0, gray(ridgeTone, clamp01(0.92 * strength)));
        ridgeGradient.addColorStop(0.52, gray(ridgeTone, clamp01(0.72 * strength)));
        ridgeGradient.addColorStop(0.84, gray(filmTone, clamp01(0.32 * strength)));
        ridgeGradient.addColorStop(1, gray(cleanByte, 0));
        roughness.strokeStyle = ridgeGradient;

        for (
          let ridge = 18;
          ridge < spec.radius * 0.95;
          ridge += spec.ridgeStep + 1.5 * Math.sin(ridge * 0.085)
        ) {
          const t = ridge / spec.radius;
          const baseStart = -1.62 + 0.26 * Math.sin(ridge * 0.032);
          const totalSweep = 4.35 - t * 1.15 + 0.2 * Math.cos(ridge * 0.044);
          const gap = 0.14 + 0.06 * Math.sin(ridge * 0.17);
          const midBreak = baseStart + totalSweep * (0.46 + 0.08 * Math.cos(ridge * 0.13));

          // Espessura calibrada entre 1.6px e 2.4px conforme especificado
          roughness.lineWidth = 1.95 + 0.42 * Math.cos(ridge * 0.11);

          const cx = -spec.radius * 0.2 + ridge * 0.15;
          const cy = spec.radius * 0.07 - ridge * 0.07;
          const rx = ridge;
          const ry = ridge * 0.88;
          const tilt = ridge * 0.0011;

          roughness.beginPath();
          roughness.ellipse(cx, cy, rx, ry, tilt, baseStart, midBreak - gap * 0.5);
          roughness.stroke();

          roughness.beginPath();
          roughness.ellipse(cx, cy, rx, ry, tilt, midBreak + gap * 0.5, baseStart + totalSweep);
          roughness.stroke();
        }
        roughness.restore();

        // Véu quase imperceptível de manuseio no albedo procedural
        if (dirtPower > 0.01) {
          wearColor.save();
          wearColor.translate(tileX, tileY);
          wearColor.rotate(spec.angle);
          wearColor.scale(1, spec.squash);
          const smudge = wearColor.createRadialGradient(0, 0, spec.radius * 0.08, 0, 0, spec.radius * 0.9);
          smudge.addColorStop(0, rgba(186, 178, 166, clamp01(0.055 * dirtPower * spec.weight)));
          smudge.addColorStop(0.58, rgba(192, 184, 173, clamp01(0.03 * dirtPower * spec.weight)));
          smudge.addColorStop(1, rgba(255, 255, 255, 0));
          wearColor.fillStyle = smudge;
          wearColor.fillRect(-spec.radius, -spec.radius, spec.radius * 2, spec.radius * 2);
          wearColor.restore();
        }
      }
    }
  }
}

function drawScuffPatches(
  roughness: CanvasRenderingContext2D,
  height: CanvasRenderingContext2D,
  wearColor: CanvasRenderingContext2D,
  cleanByte: number,
  matteByte: number,
) {
  const { masterIntensity, dirtAndGrime, scratchContrast, scratchDepth } = ABS_WEAR_CONTROLS;
  if (masterIntensity <= 0.001) return;

  const span = Math.max(1, matteByte - cleanByte);
  const dirtFactor = dirtAndGrime * masterIntensity;
  const scuffRoughPower = clamp01(0.45 * scratchContrast * masterIntensity);
  const scuffDepthPower = clamp01(0.32 * scratchDepth * masterIntensity);

  // [x, y, radius, angle, squash, strength]
  const scuffs: [number, number, number, number, number, number][] = [
    [386, 648, 108, -0.64, 0.44, 1.0],
    [422, 668, 68, -0.16, 0.51, 0.85],
    [714, 372, 96, 0.75, 0.4, 0.95],
    [694, 344, 58, 0.21, 0.48, 0.8],
    [126, 542, 88, -0.29, 0.46, 0.9],
    [868, 194, 92, 1.12, 0.42, 0.88],
    [256, 168, 76, -0.92, 0.5, 0.82],
    [548, 846, 102, 0.38, 0.43, 0.92],
  ];

  for (const [x, y, radius, angle, squash, weight] of scuffs) {
    const margin = radius + 12;
    for (const tileX of tilePositions(x, margin)) {
      for (const tileY of tilePositions(y, margin)) {
        // Mancha fosca de atrito no roughnessMap
        roughness.save();
        roughness.translate(tileX, tileY);
        roughness.rotate(angle);
        roughness.scale(1, squash);
        const roughTone = cleanByte + span * 0.68;
        const roughGrad = roughness.createRadialGradient(-radius * 0.22, radius * 0.08, 0, 0, 0, radius);
        roughGrad.addColorStop(0, gray(roughTone, clamp01(0.56 * weight * scuffRoughPower)));
        roughGrad.addColorStop(0.52, gray(roughTone, clamp01(0.28 * weight * scuffRoughPower)));
        roughGrad.addColorStop(1, gray(roughTone, 0));
        roughness.fillStyle = roughGrad;
        roughness.fillRect(-radius, -radius, radius * 2, radius * 2);
        roughness.restore();

        // Leve depressão de abrasão no mapa de altura
        height.save();
        height.translate(tileX, tileY);
        height.rotate(angle);
        height.scale(1, squash);
        const heightGrad = height.createRadialGradient(-radius * 0.18, 0, 0, 0, 0, radius);
        heightGrad.addColorStop(0, gray(HEIGHT_BASE - 18, clamp01(0.42 * weight * scuffDepthPower)));
        heightGrad.addColorStop(0.55, gray(HEIGHT_BASE - 10, clamp01(0.2 * weight * scuffDepthPower)));
        heightGrad.addColorStop(1, gray(HEIGHT_BASE, 0));
        height.fillStyle = heightGrad;
        height.fillRect(-radius, -radius, radius * 2, radius * 2);
        height.restore();

        // Mancha sutil acinzentada/encardida de manuseio no wearColorMap
        if (dirtFactor > 0.01) {
          wearColor.save();
          wearColor.translate(tileX, tileY);
          wearColor.rotate(angle);
          wearColor.scale(1, squash);
          const colorGrad = wearColor.createRadialGradient(-radius * 0.2, radius * 0.06, 0, 0, 0, radius);
          colorGrad.addColorStop(0, rgba(176, 168, 156, clamp01(0.115 * weight * dirtFactor)));
          colorGrad.addColorStop(0.5, rgba(184, 176, 164, clamp01(0.06 * weight * dirtFactor)));
          colorGrad.addColorStop(1, rgba(255, 255, 255, 0));
          wearColor.fillStyle = colorGrad;
          wearColor.fillRect(-radius, -radius, radius * 2, radius * 2);
          wearColor.restore();
        }
      }
    }
  }
}

function strokeTaperedCurve(
  context: CanvasRenderingContext2D,
  length: number,
  curve: number,
  width: number,
  peakColor: string,
  fadeColor: string,
  offsetY = 0,
) {
  const fade = context.createLinearGradient(0, 0, length, 0);
  fade.addColorStop(0, fadeColor);
  fade.addColorStop(0.16, peakColor);
  fade.addColorStop(0.82, peakColor);
  fade.addColorStop(1, fadeColor);
  context.strokeStyle = fade;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(0, offsetY);
  context.quadraticCurveTo(length * 0.47, curve + offsetY, length, offsetY);
  context.stroke();
}

interface ScratchTier {
  count: number;
  minWidth: number;
  maxWidth: number;
  minLength: number;
  maxLength: number;
  straightChance: number;
  clusterChance: number;
  depthWeight: number;
  roughWeight: number;
  stressMark: boolean;
}

const SCRATCH_TIERS: ScratchTier[] = [
  // ~35 riscos profundos e largos (1.8px–3.2px) de encaixe/atrito forte com stress-marks
  {
    count: 36,
    minWidth: 1.8,
    maxWidth: 3.2,
    minLength: 48,
    maxLength: 158,
    straightChance: 0.48,
    clusterChance: 0.56,
    depthWeight: 1.0,
    roughWeight: 1.0,
    stressMark: true,
  },
  // ~180 riscos médios (1.1px–1.8px) bem visíveis em plano médio
  {
    count: 184,
    minWidth: 1.1,
    maxWidth: 1.8,
    minLength: 20,
    maxLength: 76,
    straightChance: 0.42,
    clusterChance: 0.5,
    depthWeight: 0.68,
    roughWeight: 0.84,
    stressMark: false,
  },
  // ~320 microarranhões finos (0.7px–1.1px) de atrito em caixa de peças
  {
    count: 324,
    minWidth: 0.7,
    maxWidth: 1.1,
    minLength: 7,
    maxLength: 32,
    straightChance: 0.36,
    clusterChance: 0.44,
    depthWeight: 0.42,
    roughWeight: 0.64,
    stressMark: false,
  },
];

function drawScratches(
  roughness: CanvasRenderingContext2D,
  height: CanvasRenderingContext2D,
  wearColor: CanvasRenderingContext2D,
  random: () => number,
  cleanByte: number,
  matteByte: number,
) {
  const { masterIntensity, scratchDepth, scratchContrast, dirtAndGrime } = ABS_WEAR_CONTROLS;
  if (masterIntensity <= 0.001) return;

  const span = Math.max(1, matteByte - cleanByte);
  const depthPower = scratchDepth * masterIntensity;
  const contrastPower = scratchContrast * masterIntensity;
  const dirtPower = dirtAndGrime * masterIntensity;

  for (const tier of SCRATCH_TIERS) {
    for (let index = 0; index < tier.count; index++) {
      let x = random() * SIZE;
      let y = random() * SIZE;
      if (random() < tier.clusterChance) {
        const cluster = WEAR_CLUSTERS[Math.floor(random() * WEAR_CLUSTERS.length)];
        const direction = random() * TAU;
        const distance = Math.sqrt(random()) * cluster.radius;
        x = cluster.x + Math.cos(direction) * distance;
        y = cluster.y + Math.sin(direction) * distance * 0.76;
      }

      const angle = random() * TAU;
      const length = tier.minLength + random() * (tier.maxLength - tier.minLength);
      const curve = random() < tier.straightChance ? 0 : (random() - 0.5) * length * 0.56;
      const width = tier.minWidth + random() * (tier.maxWidth - tier.minWidth);
      const localStrength = 0.62 + random() * 0.38;
      const margin = length + Math.abs(curve) + 8;

      const roughAlpha = clamp01(tier.roughWeight * localStrength * contrastPower * 0.58);
      const roughValue = cleanByte + span * clamp01(0.72 + 0.28 * tier.roughWeight * localStrength);

      const grooveDrop = (36 + 76 * tier.depthWeight * localStrength) * Math.min(1.45, depthPower * 0.65);
      const grooveValue = clampByte(HEIGHT_BASE - grooveDrop);
      const grooveAlpha = clamp01((0.55 + 0.42 * tier.depthWeight) * Math.min(1.25, depthPower * 0.7));

      const rimLift = (18 + 46 * tier.depthWeight * localStrength) * Math.min(1.4, depthPower * 0.6);
      const rimValue = clampByte(HEIGHT_BASE + rimLift);
      const rimAlpha = clamp01(0.72 * grooveAlpha);
      const sideSign = index % 2 === 0 ? 1 : -1;

      for (const tileX of tilePositions(x, margin)) {
        for (const tileY of tilePositions(y, margin)) {
          // 1. Reflexo fosco nítido no roughnessMap / clearcoatRoughnessMap
          roughness.save();
          roughness.translate(tileX, tileY);
          roughness.rotate(angle);
          if (tier.stressMark) {
            // Halo fosco suave ao redor dos sulcos profundos
            strokeTaperedCurve(
              roughness,
              length,
              curve,
              width * 1.85,
              gray(roughValue, roughAlpha * 0.38),
              gray(roughValue, 0),
            );
          }
          strokeTaperedCurve(
            roughness,
            length,
            curve,
            width,
            gray(roughValue, roughAlpha),
            gray(roughValue, 0),
          );
          roughness.restore();

          // 2. Sulco 3D profundo + rebordo de plástico deslocado no mapa de altura -> Sobel normalMap
          height.save();
          height.translate(tileX, tileY);
          height.rotate(angle);
          strokeTaperedCurve(
            height,
            length,
            curve,
            width * 0.78,
            gray(rimValue, rimAlpha),
            gray(HEIGHT_BASE, 0),
            sideSign * width * 0.72,
          );
          if (tier.stressMark) {
            strokeTaperedCurve(
              height,
              length,
              curve,
              width * 0.58,
              gray(rimValue, rimAlpha * 0.65),
              gray(HEIGHT_BASE, 0),
              -sideSign * width * 0.7,
            );
          }
          strokeTaperedCurve(
            height,
            length,
            curve,
            width,
            gray(grooveValue, grooveAlpha),
            gray(HEIGHT_BASE, 0),
          );
          height.restore();

          // 3. Stress-marks / micro-resíduo nos sulcos mais profundos (apenas wearColorMap procedural)
          if (tier.stressMark || (tier.roughWeight > 0.8 && localStrength > 0.86)) {
            wearColor.save();
            wearColor.translate(tileX, tileY);
            wearColor.rotate(angle);

            // Micro-sombra/poeira retida na valeta profunda + borda limpa esbranquiçada de tensão do ABS
            const grooveShadeAlpha = clamp01(
              (tier.stressMark ? 0.13 : 0.065) * localStrength * (0.55 * contrastPower + 0.45 * dirtPower) * 0.55,
            );
            strokeTaperedCurve(
              wearColor,
              length,
              curve,
              width * 0.85,
              rgba(168, 161, 151, grooveShadeAlpha),
              rgba(255, 255, 255, 0),
            );
            if (tier.stressMark) {
              const stressAlpha = clamp01(0.28 * localStrength * contrastPower * 0.55);
              strokeTaperedCurve(
                wearColor,
                length,
                curve,
                width * 0.62,
                rgba(255, 255, 255, stressAlpha),
                rgba(255, 255, 255, 0),
                sideSign * width * 0.68,
              );
            }
            wearColor.restore();
          }
        }
      }
    }
  }
}

function drawDirtSpecksAndEdgePits(
  roughness: CanvasRenderingContext2D,
  height: CanvasRenderingContext2D,
  wearColor: CanvasRenderingContext2D,
  random: () => number,
  cleanByte: number,
  matteByte: number,
) {
  const { masterIntensity, dirtAndGrime, scratchDepth } = ABS_WEAR_CONTROLS;
  if (masterIntensity <= 0.001) return;

  const span = Math.max(1, matteByte - cleanByte);
  const dirtPower = dirtAndGrime * masterIntensity;
  const depthPower = scratchDepth * masterIntensity;

  // Poeira acumulada em grãos escuros esparsos (#b8b0a4 / #9e9689) e fiapos microscópicos
  if (dirtPower > 0.001) {
    const speckCount = 175;
    for (let index = 0; index < speckCount; index++) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const angle = random() * TAU;
      const isFiber = random() < 0.18;
      const size = isFiber ? 5.5 + random() * 6.5 : 1.4 + random() * 2.4;
      const strength = 0.48 + random() * 0.52;
      const darkVariant = random() < 0.45;
      const margin = size + 4;

      const roughAlpha = clamp01(0.55 * strength * Math.min(1.4, dirtPower * 0.72));
      const roughTone = cleanByte + span * 0.86;
      const heightAlpha = clamp01(0.42 * strength * Math.min(1.3, dirtPower * 0.65));
      // #b8b0a4 (184, 176, 164) / #9e9689 (158, 150, 137)
      const dirtColor = darkVariant
        ? rgba(158, 150, 137, clamp01((isFiber ? 0.24 : 0.34) * strength * dirtPower * 0.62))
        : rgba(184, 176, 164, clamp01((isFiber ? 0.22 : 0.3) * strength * dirtPower * 0.62));

      for (const tileX of tilePositions(x, margin)) {
        for (const tileY of tilePositions(y, margin)) {
          for (const entry of [
            { ctx: roughness, style: gray(roughTone, roughAlpha), widthScale: 1 },
            { ctx: height, style: gray(HEIGHT_BASE + 34, heightAlpha), widthScale: 0.9 },
            { ctx: wearColor, style: dirtColor, widthScale: 1.05 },
          ]) {
            const { ctx, style, widthScale } = entry;
            ctx.save();
            ctx.translate(tileX, tileY);
            ctx.rotate(angle);
            ctx.beginPath();
            if (isFiber) {
              ctx.moveTo(-size * 0.5, 0);
              ctx.quadraticCurveTo(-size * 0.08, -size * 0.36, size * 0.5, size * 0.16);
              ctx.lineWidth = 1.05 * widthScale;
              ctx.strokeStyle = style;
              ctx.stroke();
            } else {
              const s = size * widthScale;
              ctx.moveTo(-s * 0.52, -s * 0.08);
              ctx.lineTo(-s * 0.14, -s * 0.48);
              ctx.lineTo(s * 0.5, -s * 0.14);
              ctx.lineTo(s * 0.24, s * 0.44);
              ctx.lineTo(-s * 0.34, s * 0.32);
              ctx.closePath();
              ctx.fillStyle = style;
              ctx.fill();
            }
            ctx.restore();
          }
        }
      }
    }
  }

  // Micro-picotes de borda/encaixe (marcas de dente/pino nas quinas e áreas de contato)
  const pitCount = 30;
  for (let index = 0; index < pitCount; index++) {
    const nearSeam = index < 18;
    const x = random() * SIZE;
    const y = nearSeam
      ? (index % 2 === 0 ? 10 + random() * 52 : SIZE - 62 + random() * 52)
      : random() * SIZE;
    const radius = 1.35 + random() * 1.65;
    const margin = radius + 5;
    const pitDepth = clamp01(0.78 * Math.min(1.35, depthPower * 0.65));

    for (const tileX of tilePositions(x, margin)) {
      for (const tileY of tilePositions(y, margin)) {
        const pit = height.createRadialGradient(
          tileX - radius * 0.22,
          tileY - radius * 0.18,
          0,
          tileX,
          tileY,
          radius + 1.4,
        );
        pit.addColorStop(0, gray(28, pitDepth));
        pit.addColorStop(0.55, gray(66, pitDepth * 0.85));
        pit.addColorStop(0.8, gray(166, pitDepth * 0.62));
        pit.addColorStop(1, gray(HEIGHT_BASE, 0));
        height.fillStyle = pit;
        height.fillRect(tileX - radius - 2, tileY - radius - 2, (radius + 2) * 2, (radius + 2) * 2);

        roughness.fillStyle = gray(cleanByte + span * 0.9, clamp01(0.78 * Math.min(1.3, masterIntensity * 0.75)));
        roughness.beginPath();
        roughness.ellipse(tileX, tileY, radius * 1.05, radius * 0.74, index * 0.47, 0, TAU);
        roughness.fill();

        if (dirtPower > 0.01) {
          wearColor.fillStyle = rgba(158, 150, 137, clamp01(0.24 * dirtPower * 0.65));
          wearColor.beginPath();
          wearColor.ellipse(tileX, tileY, radius * 0.9, radius * 0.66, index * 0.47, 0, TAU);
          wearColor.fill();
        }
      }
    }
  }
}

function createSurface(fillStyle: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = fillStyle;
  context.fillRect(0, 0, SIZE, SIZE);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  return context;
}

/**
 * Converte o canvas de altura (1024×1024) em um normalMap tangent-space real via filtro Sobel 3×3
 * com wrap-around contínuo nas bordas para tiling sem costura.
 */
function createNormalCanvasFromHeight(heightContext: CanvasRenderingContext2D): HTMLCanvasElement {
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = normalCanvas.height = SIZE;
  const normalContext = normalCanvas.getContext('2d');
  if (!normalContext) return normalCanvas;

  const source = heightContext.getImageData(0, 0, SIZE, SIZE).data;
  const output = normalContext.createImageData(SIZE, SIZE);
  const dst = output.data;
  const inv255 = 1 / 255;

  for (let y = 0; y < SIZE; y++) {
    const ym1 = ((y - 1) & MASK) * SIZE;
    const y0 = y * SIZE;
    const yp1 = ((y + 1) & MASK) * SIZE;

    for (let x = 0; x < SIZE; x++) {
      const xm1 = (x - 1) & MASK;
      const xp1 = (x + 1) & MASK;

      const tl = source[(ym1 + xm1) * 4] * inv255;
      const tc = source[(ym1 + x) * 4] * inv255;
      const tr = source[(ym1 + xp1) * 4] * inv255;
      const ml = source[(y0 + xm1) * 4] * inv255;
      const mr = source[(y0 + xp1) * 4] * inv255;
      const bl = source[(yp1 + xm1) * 4] * inv255;
      const bc = source[(yp1 + x) * 4] * inv255;
      const br = source[(yp1 + xp1) * 4] * inv255;

      const dX = tr + 2 * mr + br - (tl + 2 * ml + bl);
      const dY = bl + 2 * bc + br - (tl + 2 * tc + tr);

      // CanvasTexture usa flipY = true por padrão no Three.js (+U = +x, +V = -y)
      const nx = -dX * SOBEL_STRENGTH;
      const ny = dY * SOBEL_STRENGTH;
      const nz = 1;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const offset = (y0 + x) * 4;
      dst[offset] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      dst[offset + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      dst[offset + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      dst[offset + 3] = 255;
    }
  }

  normalContext.putImageData(output, 0, 0);
  return normalCanvas;
}

function createTexture(canvas: HTMLCanvasElement, srgb = false) {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  texture.repeat.set(1, 1);
  texture.anisotropy = ANISOTROPY;
  return texture;
}

function createMaps() {
  const cleanByte = clampByte(ABS_WEAR_CONTROLS.cleanPlasticGloss * 255);
  const matteByte = clampByte(Math.max(ABS_WEAR_CONTROLS.cleanPlasticGloss, ABS_WEAR_CONTROLS.wornPlasticMatte) * 255);

  const roughness = createSurface(gray(cleanByte));
  const height = createSurface(gray(HEIGHT_BASE));
  const wearColor = createSurface('#ffffff');
  if (!roughness || !height || !wearColor) {
    return { procedural: EMPTY_MAPS, minifig: EMPTY_MAPS };
  }

  let seed = 0x3f96a2bd;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  drawScuffPatches(roughness, height, wearColor, cleanByte, matteByte);
  drawMacroFingerprints(roughness, wearColor, cleanByte, matteByte);
  drawScratches(roughness, height, wearColor, random, cleanByte, matteByte);
  drawDirtSpecksAndEdgePits(roughness, height, wearColor, random, cleanByte, matteByte);

  const normalCanvas = createNormalCanvasFromHeight(height);
  const minifigRoughness = createTexture(roughness.canvas, false);
  const minifigNormal = createTexture(normalCanvas, false);

  const proceduralRepeat = ABS_WEAR_CONTROLS.proceduralUvRepeat;
  const proceduralRoughness = minifigRoughness.clone();
  const proceduralNormal = minifigNormal.clone();
  const proceduralWearColor = createTexture(wearColor.canvas, true);

  for (const texture of [proceduralRoughness, proceduralNormal, proceduralWearColor]) {
    texture.repeat.setScalar(proceduralRepeat);
    texture.needsUpdate = true;
  }

  return {
    // CRÍTICO: A minifigura .glb nunca recebe wearColorMap para preservar 100% do material.map original
    minifig: {
      roughnessMap: minifigRoughness,
      normalMap: minifigNormal,
      wearColorMap: null,
    },
    procedural: {
      roughnessMap: proceduralRoughness,
      normalMap: proceduralNormal,
      wearColorMap: proceduralWearColor,
    },
  };
}

export function getAbsImperfectionMaps(surface: 'procedural' | 'minifig'): AbsImperfectionMaps {
  if (typeof document === 'undefined') return EMPTY_MAPS;
  return (cachedMaps ??= createMaps())[surface];
}

export function getAllAbsImperfectionTextures(): Texture[] {
  if (typeof document === 'undefined') return [];
  const generated = (cachedMaps ??= createMaps());
  return [
    generated.minifig.roughnessMap,
    generated.minifig.normalMap,
    generated.procedural.roughnessMap,
    generated.procedural.normalMap,
    generated.procedural.wearColorMap,
  ].filter((texture): texture is CanvasTexture => texture !== null);
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (!cachedMaps) return;
    const seen = new Set<CanvasTexture>();
    for (const group of [cachedMaps.minifig, cachedMaps.procedural]) {
      for (const tex of [group.roughnessMap, group.normalMap, group.wearColorMap]) {
        if (tex && !seen.has(tex)) {
          seen.add(tex);
          tex.dispose();
        }
      }
    }
    cachedMaps = undefined;
  });
}
