import { ABS_WEAR_CONFIG, getAbsImperfectionMaps } from './absImperfections';

export const STUD_PITCH = 0.8;
export const BRICK_HEIGHT = 0.96;
export const PLATE_HEIGHT = 0.32;
export const STUD_RADIUS = 0.24;
export const STUD_HEIGHT = 0.17;
export const SEAM_GAP = 0.014;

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

const WORN_ABS_FINISH = {
  // Three.js multiplies these scalars by the maps; clean texels land on ABS_WEAR_CONFIG.cleanGloss.
  roughness: ABS_WEAR_CONFIG.roughnessScale,
  clearcoat: 0.65,
  clearcoatRoughness: ABS_WEAR_CONFIG.roughnessScale,
};

function wornAbsFinish(surface: 'procedural' | 'minifig', bumpScale: number) {
  return {
    ...CLEAN_ABS_FINISH,
    ...WORN_ABS_FINISH,
    bumpScale,
    get roughnessMap() { return getAbsImperfectionMaps(surface).roughnessMap; },
    get clearcoatRoughnessMap() { return getAbsImperfectionMaps(surface).roughnessMap; },
    get bumpMap() { return getAbsImperfectionMaps(surface).bumpMap; },
  };
}

export const ABS_FINISH = wornAbsFinish('procedural', 0.014);
export const MINIFIG_ABS_FINISH = wornAbsFinish('minifig', 0.006);
