import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { MathUtils, Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PROJECTS } from '../data/projects';
import { usePortfolioStore } from '../store/usePortfolioStore';
import type { PortfolioStep } from '../store/usePortfolioStore';

const KEYFRAMES: Record<PortfolioStep, { position: Vector3; target: Vector3 }> = {
  1: { position: new Vector3(5.35, 5.15, 9.1), target: new Vector3(0, 1.77, 0) },
  2: { position: new Vector3(3.2, 5.35, 10.8), target: new Vector3(0, 2.46, 0) },
  3: { position: new Vector3(4.2, 4.1, 8.4), target: new Vector3(0, 1.28, 0) },
  4: { position: new Vector3(3.3, 4.9, 8.8), target: new Vector3(0, 2.18, 0) },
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

export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const motion = useRef({
    position: KEYFRAMES[1].position.clone(),
    target: KEYFRAMES[1].target.clone(),
    lookAt: KEYFRAMES[1].target.clone(),
    goalPosition: new Vector3(),
    goalTarget: new Vector3(),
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
    const { activeStep, scrollProgress, selectedProjectId, isExploded } = state;
    const stepProgress = 'stepProgress' in state && typeof state.stepProgress === 'number'
      ? state.stepProgress
      : MathUtils.clamp(scrollProgress * 4 - (activeStep - 1), 0, 1);
    const keyframe = KEYFRAMES[activeStep];
    const next = activeStep < 4 ? KEYFRAMES[(activeStep + 1) as PortfolioStep] : keyframe;
    const blend = MathUtils.smoothstep(stepProgress, 0.78, 1);
    const { position, target, goalPosition, goalTarget, lookAt, previousTarget, savedPosition } = motion;
    goalPosition.copy(keyframe.position).lerp(next.position, blend);
    goalTarget.copy(keyframe.target).lerp(next.target, blend);

    const project = activeStep === 3 && selectedProjectId ? PROJECTS_BY_ID.get(selectedProjectId) : undefined;
    if (project) {
      goalTarget.set(...project.gridSlot);
      goalTarget.y += 0.58;
      goalPosition.set(...project.focusOffset).add(goalTarget);
    } else if (isExploded && (activeStep === 1 || activeStep === 2)) {
      const rise = activeStep === 2 ? 0.65 : 0.1;
      goalTarget.y += rise;
      goalPosition.y += rise;
      goalPosition.sub(goalTarget).multiplyScalar(activeStep === 2 ? 1.16 : 1.26).add(goalTarget);
    }

    const aspect = size.width / Math.max(size.height, 1);
    goalPosition.sub(goalTarget).multiplyScalar(Math.max(1, 1.08 / Math.max(aspect, 0.2))).add(goalTarget);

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
