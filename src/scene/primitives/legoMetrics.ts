import { getAbsImperfectionMaps } from './absImperfections';

export const STUD_PITCH = 0.8;
export const BRICK_HEIGHT = 0.96;
export const PLATE_HEIGHT = 0.32;
export const STUD_RADIUS = 0.24;
export const STUD_HEIGHT = 0.17;
export const SEAM_GAP = 0.015;
export const MINIFIG_ABS_BUMP_SCALE = 0.0055;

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
  // Three.js multiplies these scalars by the maps, so clean texels land near 0.18.
  roughness: 0.92,
  clearcoat: 0.65,
  clearcoatRoughness: 0.92,
  bumpScale: 0.0075,
  get roughnessMap() { return getAbsImperfectionMaps().roughnessMap; },
  get clearcoatRoughnessMap() { return getAbsImperfectionMaps().roughnessMap; },
  get bumpMap() { return getAbsImperfectionMaps().bumpMap; },
};
