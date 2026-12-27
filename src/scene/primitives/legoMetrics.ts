import { Vector2 } from 'three';
import { ABS_WEAR_CONTROLS, getAbsImperfectionMaps } from './absImperfections';

export const STUD_PITCH = 0.8;
export const BRICK_HEIGHT = 0.96;
export const PLATE_HEIGHT = 0.32;
export const STUD_RADIUS = 0.24;
export const STUD_HEIGHT = 0.17;
export const SEAM_GAP = 0.015;

export const CLEAN_ABS_FINISH = {
  roughness: 0.22,
  metalness: 0.02,
  clearcoat: 0.35,
  clearcoatRoughness: 0.18,
  envMapIntensity: 0.85,
  map: null,
  roughnessMap: null,
  clearcoatRoughnessMap: null,
  normalMap: null,
  normalScale: new Vector2(0, 0),
};

// Com roughness = 1.0 e clearcoatRoughness = 1.0, o próprio roughnessMap controla
// todo o intervalo físico entre cleanPlasticGloss (~0.11) e wornPlasticMatte (~0.94).
const WORN_ABS_SCALARS = {
  roughness: 1.0,
  metalness: 0.02,
  clearcoat: 0.72,
  clearcoatRoughness: 1.0,
  envMapIntensity: 0.95,
};

const normalStrength = ABS_WEAR_CONTROLS.scratchDepth * ABS_WEAR_CONTROLS.masterIntensity;
// ~1.20 nos blocos procedurais e ~0.85 na minifigura .glb nos controles padrão (1.35 * 1.45)
const PROCEDURAL_NORMAL_SCALE = new Vector2(0.613 * normalStrength, 0.613 * normalStrength);
const MINIFIG_NORMAL_SCALE = new Vector2(0.434 * normalStrength, 0.434 * normalStrength);

export const ABS_FINISH = {
  ...WORN_ABS_SCALARS,
  normalScale: PROCEDURAL_NORMAL_SCALE,
  get map() {
    return getAbsImperfectionMaps('procedural').wearColorMap;
  },
  get roughnessMap() {
    return getAbsImperfectionMaps('procedural').roughnessMap;
  },
  get clearcoatRoughnessMap() {
    return getAbsImperfectionMaps('procedural').roughnessMap;
  },
  get normalMap() {
    return getAbsImperfectionMaps('procedural').normalMap;
  },
};

/**
 * Acabamento exclusivo para `minifig.glb` (repeat 1×1):
 * aplica apenas roughnessMap, clearcoatRoughnessMap e normalMap, sem tocar no material.map original.
 */
export const MINIFIG_ABS_FINISH = {
  ...WORN_ABS_SCALARS,
  normalScale: MINIFIG_NORMAL_SCALE,
  get roughnessMap() {
    return getAbsImperfectionMaps('minifig').roughnessMap;
  },
  get clearcoatRoughnessMap() {
    return getAbsImperfectionMaps('minifig').roughnessMap;
  },
  get normalMap() {
    return getAbsImperfectionMaps('minifig').normalMap;
  },
};

export type MinifigAbsFinish = typeof MINIFIG_ABS_FINISH;
