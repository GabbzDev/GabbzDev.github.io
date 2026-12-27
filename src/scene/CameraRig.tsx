import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PROJECTS } from '../data/projects';
import { usePortfolioStore } from '../store/usePortfolioStore';
import type { PortfolioState, PortfolioStep } from '../store/usePortfolioStore';
import {
  getExplodeOffset, getExtraction, getModuleLayout, HUB_BASE_Y, HUB_EXPLODED_FRAME, HUB_OVERVIEW_FRAME,
} from './modules/moduleLayout';
import { FAREWELL_FRAME } from './sections/TimelineScene';
import { getStageExitBlend } from './stageScroll';

const KEYFRAMES: Record<PortfolioStep, { position: Vector3; target: Vector3 }> = {
  1: { position: new Vector3(5.35, 5.15, 9.1), target: new Vector3(0, 1.77, 0) },
  2: { position: new Vector3(3.2, 5.35, 10.8), target: new Vector3(0, 2.46, 0) },
  3: { position: new Vector3(2.7, 5.5, 9.2), target: new Vector3(...HUB_OVERVIEW_FRAME.center) },
  4: { position: new Vector3(3.3, 5.6, 8.8), target: new Vector3(...FAREWELL_FRAME.center) },
};
const PROJECTS_BY_ID = new Map(PROJECTS.map((project) => [project.id, project]));

export const INITIAL_CAMERA_POSITION = KEYFRAMES[1].position.toArray();

function dampVector(value: Vector3, goal: Vector3, speed: number, delta: number) {
  value.set(
    MathUtils.damp(value.x, goal.x, speed, delta),
    MathUtils.damp(value.y, goal.y, speed, delta),
    MathUtils.damp(value.z, goal.z, speed, delta),
  );
}

function setCameraFrame(
  step: PortfolioStep, state: PortfolioState, aspect: number, halfFov: number,
  position: Vector3, target: Vector3, offset: Vector3,
) {
  const keyframe = KEYFRAMES[step];
  const exploded = state.activeStep === step && state.isExploded;
  const project = step === 3 && state.activeStep === 3 && state.selectedProjectId
    ? PROJECTS_BY_ID.get(state.selectedProjectId)
    : undefined;
  position.copy(keyframe.position).sub(keyframe.target);
  target.copy(keyframe.target);

  if (step >= 3) {
    const frame = step === 4 ? FAREWELL_FRAME : exploded ? HUB_EXPLODED_FRAME : HUB_OVERVIEW_FRAME;
    let radius = frame.radius;
    target.set(...frame.center);
    if (project) {
      const layout = getModuleLayout(project.id);
      target.set(...project.gridSlot).add(offset.set(...layout.frameCenter));
      target.add(offset.set(...getExtraction(project)));
      if (exploded) target.add(offset.set(...getExplodeOffset(project)));
      target.y += HUB_BASE_Y;
      position.set(...project.focusOffset);
      position.y = Math.max(1.35, position.y);
      radius = layout.frameRadius;
    }
    // The bounding sphere must fit the narrower of the horizontal and vertical views,
    // including after the user rotates away from the default view.
    const limitingAngle = Math.atan(Math.tan(halfFov) * Math.min(1, aspect));
    position.setLength((radius * 1.06) / Math.sin(limitingAngle));
  } else {
    if (exploded) {
      target.y += step === 2 ? 0.65 : 0.1;
      position.multiplyScalar(step === 2 ? 1.16 : 1.26);
    }
    position.multiplyScalar(Math.max(1, 1.08 / Math.max(aspect, 0.2)));
  }
  position.add(target);
}

export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const motion = useRef({
    position: KEYFRAMES[1].position.clone(),
    target: KEYFRAMES[1].target.clone(),
    lookAt: KEYFRAMES[1].target.clone(),
    goalPosition: new Vector3(),
    goalTarget: new Vector3(),
    nextPosition: new Vector3(),
    nextTarget: new Vector3(),
    offset: new Vector3(),
    previousTarget: new Vector3(),
    savedPosition: new Vector3(),
    resetTick: 0,
  }).current;

  // Preserve native vertical touch scrolling even when orbit rotation is enabled.
  useEffect(() => {
    canvas.style.touchAction = 'pan-y';
  }, [canvas]);

  useFrame(({ camera, size }, elapsed) => {
    const orbit = controls.current;
    if (!orbit) return;
    const state = usePortfolioStore.getState();
    const delta = Math.min(elapsed, 0.05);
    const { activeStep } = state;
    const aspect = Math.max(0.05, size.width / Math.max(size.height, 1));
    const halfFov = MathUtils.degToRad(camera instanceof PerspectiveCamera ? camera.getEffectiveFOV() : 40) / 2;
    const blend = getStageExitBlend(state);
    const {
      position, target, goalPosition, goalTarget, nextPosition, nextTarget, offset,
      lookAt, previousTarget, savedPosition,
    } = motion;
    setCameraFrame(activeStep, state, aspect, halfFov, goalPosition, goalTarget, offset);
    if (activeStep < 4 && blend > 0) {
      const nextStep = (activeStep + 1) as PortfolioStep;
      setCameraFrame(nextStep, state, aspect, halfFov, nextPosition, nextTarget, offset);
      goalPosition.lerp(nextPosition, blend);
      goalTarget.lerp(nextTarget, blend);
    }

    previousTarget.copy(target);
    const previousDistance = position.distanceTo(target);
    dampVector(position, goalPosition, 5, delta);
    dampVector(target, goalTarget, 5, delta);

    const reset = motion.resetTick !== state.cameraResetTick;
    if (reset || (orbit.enabled && !state.isOrbitEnabled)) {
      // Drain residual drag momentum without displacing the current view.
      savedPosition.copy(camera.position);
      orbit.enableDamping = false;
      orbit.update();
      orbit.enableDamping = true;
      camera.position.copy(savedPosition);
    }
    motion.resetTick = state.cameraResetTick;
    orbit.enabled = state.isOrbitEnabled;

    if (orbit.enabled) {
      camera.position.sub(lookAt).multiplyScalar(position.distanceTo(target) / previousDistance);
      lookAt.add(target).sub(previousTarget);
      camera.position.add(lookAt);
    } else {
      dampVector(camera.position, position, 8, delta);
      dampVector(lookAt, target, 8, delta);
      camera.lookAt(lookAt);
    }
    orbit.target.copy(lookAt);
  }, -2);

  return (
    <OrbitControls
      ref={controls}
      domElement={canvas}
      enabled={false}
      enableDamping
      dampingFactor={0.06}
      enableZoom={false}
      enablePan={false}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2 - 0.08}
    />
  );
}
