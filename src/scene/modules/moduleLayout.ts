import type { ProjectModule, Vec3Tuple } from '../../data/projects';

export interface ModuleProps {
  project: ProjectModule;
}

/**
 * Shared spatial contract between the hub scene, the module shell and the camera rig.
 * Every coordinate below is expressed in "hub space": the origin sits on the top face
 * of the stepped baseplate, and `gridSlot` from `src/data/projects.ts` anchors each module.
 */

/** Lifts the stepped baseplate so its underside rests on the studio floor. */
export const HUB_BASE_Y = 0.66;

/** Extra vertical clearance applied to every module in exploded view so the connector pins show. */
export const EXPLODE_LIFT = 1.6;

export interface ModuleLayout {
  /** Centre of the module's content relative to its `gridSlot` (keeps modules from colliding). */
  contentOffset: Vec3Tuple;
  /** Underside of the module in local space, where the connector pins are extruded. */
  bottomY: number;
  /** Stud footprint (width x depth) used to place connector pins. */
  footprint: [number, number];
  /** Bounding sphere (local space, includes `contentOffset`) used to frame the camera. */
  frameCenter: Vec3Tuple;
  frameRadius: number;
}

export const MODULE_LAYOUT: Record<string, ModuleLayout> = {
  'portable-penguin': {
    contentOffset: [0, 0, 0],
    bottomY: 0,
    footprint: [3, 3],
    frameCenter: [0, 0.8, 0.35],
    frameRadius: 2.05,
  },
  'auto-cut-pipeline': {
    contentOffset: [0, 0, -0.4],
    bottomY: 0,
    footprint: [3, 2],
    frameCenter: [0, 0.82, 0.05],
    frameRadius: 2.1,
  },
  'smp-combat-system': {
    contentOffset: [0.4, 0, 0],
    bottomY: -0.6,
    footprint: [2, 3],
    frameCenter: [0.4, 0.65, 0],
    frameRadius: 2.35,
  },
  'expansion-slot': {
    contentOffset: [-0.4, 0, 0],
    bottomY: -0.4,
    footprint: [2, 2],
    frameCenter: [-0.4, 0.7, -0.2],
    frameRadius: 2.2,
  },
};

const FALLBACK_LAYOUT: ModuleLayout = {
  contentOffset: [0, 0, 0],
  bottomY: 0,
  footprint: [2, 2],
  frameCenter: [0, 0.6, 0],
  frameRadius: 1.8,
};

export function getModuleLayout(projectId: string): ModuleLayout {
  return MODULE_LAYOUT[projectId] ?? FALLBACK_LAYOUT;
}

/**
 * How far a selected module slides out of the structure, derived from the data-driven
 * `focusOffset` (the same direction the camera uses to inspect it).
 */
export function getExtraction(project: ProjectModule): Vec3Tuple {
  const [x, y, z] = project.focusOffset;
  return [x * 0.3, y * 0.15, z * 0.32];
}

/** Offset applied to a module in exploded view (data-driven vector + shared clearance lift). */
export function getExplodeOffset(project: ProjectModule): Vec3Tuple {
  const [x, y, z] = project.explodeVector;
  return [x, y + EXPLODE_LIFT, z];
}

/** Bounding spheres (world space) for the two un-focused hub views. */
export const HUB_OVERVIEW_FRAME = { center: [0, 1.5, 0.1] as Vec3Tuple, radius: 4.2 };
export const HUB_EXPLODED_FRAME = { center: [0, 3.2, 0.1] as Vec3Tuple, radius: 5.1 };

export const FAREWELL_FRAME = { center: [0, 1.55, -0.1] as Vec3Tuple, radius: 3.7 };
