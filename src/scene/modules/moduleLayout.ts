import type { ProjectModule, Vec3Tuple } from '../../data/projects';
import { usePortfolioStore } from '../../store/usePortfolioStore';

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

interface Frame {
  center: Vec3Tuple;
  radius: number;
}

export interface ModuleLayout {
  /** Centre of the module's content relative to its `gridSlot` (keeps modules from colliding). */
  contentOffset: Vec3Tuple;
  /** Underside of the module in local space, where the connector pins are extruded. */
  bottomY: number;
  /** Stud footprint (width x depth) used to place connector pins. */
  footprint: [number, number];
  /** How far the module slides out of its sector while it is selected. */
  extraction: Vec3Tuple;
  /** Bounding sphere (local space, includes `contentOffset`) used to frame the camera. */
  readonly frameCenter: Vec3Tuple;
  readonly frameRadius: number;
}

/** The camera frame follows the exploded state: a pulled-apart module is about twice as tall. */
function defineLayout(
  footprint: [number, number], extraction: Vec3Tuple, rest: Frame, exploded: Frame,
): ModuleLayout {
  const frame = () => (usePortfolioStore.getState().isExploded ? exploded : rest);
  return {
    contentOffset: [0, 0, 0],
    bottomY: 0,
    footprint,
    extraction,
    get frameCenter() { return frame().center; },
    get frameRadius() { return frame().radius; },
  };
}

export const MODULE_LAYOUT: Record<string, ModuleLayout> = {
  'portable-penguin': defineLayout([2, 2], [0, 0.06, 0.45],
    { center: [0, 1.15, 0.1], radius: 1.7 }, { center: [0, 1.9, 0.1], radius: 2.3 }),
  'auto-cut-pipeline': defineLayout([4, 2], [0, 0.4, -0.35],
    { center: [0, 1.15, 0], radius: 2.0 }, { center: [0, 1.85, 0], radius: 2.5 }),
  'smp-combat-system': defineLayout([2, 3], [0.35, 0.2, 0.3],
    { center: [0, 1.45, 0], radius: 2.1 }, { center: [0, 2.2, 0], radius: 2.6 }),
  'expansion-slot': defineLayout([2, 3], [-0.35, 0.2, 0.3],
    { center: [0, 1.6, 0], radius: 2.15 }, { center: [0, 2.35, 0], radius: 2.75 }),
};

const FALLBACK_LAYOUT = defineLayout([2, 2], [0, 0.2, 0.4],
  { center: [0, 0.6, 0], radius: 1.8 }, { center: [0, 0.8, 0], radius: 2 });

export function getModuleLayout(projectId: string): ModuleLayout {
  return MODULE_LAYOUT[projectId] ?? FALLBACK_LAYOUT;
}

/** Slide-out of a selected module: always away from its neighbours' sectors. */
export function getExtraction(project: ProjectModule): Vec3Tuple {
  return getModuleLayout(project.id).extraction;
}

/** Offset applied to a module in exploded view (data-driven vector + shared clearance lift). */
export function getExplodeOffset(project: ProjectModule): Vec3Tuple {
  const [x, y, z] = project.explodeVector;
  return [x, y + EXPLODE_LIFT, z];
}

/** Bounding spheres (world space) for the two un-focused hub views. */
export const HUB_OVERVIEW_FRAME = { center: [0, 1.55, 0] as Vec3Tuple, radius: 4.2 };
export const HUB_EXPLODED_FRAME = { center: [0, 3.2, 0] as Vec3Tuple, radius: 5.6 };
