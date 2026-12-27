import { ABS_IMPERFECTION_CONFIG, getAbsImperfectionMaps } from './absImperfections';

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
  roughnessMap: null,
  clearcoatRoughnessMap: null,
  bumpMap: null,
  bumpScale: 0,
};

export const ABS_FINISH = {
  ...CLEAN_ABS_FINISH,
  roughness: ABS_IMPERFECTION_CONFIG.baseRoughness,
  clearcoat: ABS_IMPERFECTION_CONFIG.clearcoat,
  clearcoatRoughness: ABS_IMPERFECTION_CONFIG.clearcoatRoughness,
  bumpScale: ABS_IMPERFECTION_CONFIG.bumpScale,
  get roughnessMap() { return getAbsImperfectionMaps().roughnessMap; },
  get clearcoatRoughnessMap() { return getAbsImperfectionMaps().roughnessMap; },
  get bumpMap() { return getAbsImperfectionMaps().bumpMap; },
};
