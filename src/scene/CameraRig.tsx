import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, PerspectiveCamera, Spherical, Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PROJECTS } from '../data/projects';
import { usePortfolioStore } from '../store/usePortfolioStore';
import type { PortfolioState, PortfolioStep } from '../store/usePortfolioStore';
import {
  getExplodeOffset, getExtraction, getModuleLayout, HUB_BASE_Y, HUB_EXPLODED_FRAME, HUB_OVERVIEW_FRAME,
} from './modules/moduleLayout';
import { FAREWELL_FRAME } from './sections/TimelineScene';

export const CAMERA_SWAY_YAW = 0.21;
export const CAMERA_SWAY_PITCH = 0.045;
export const CAMERA_SWAY_SPEED = 0.92;

const CAMERA_SWAY_PITCH_PHASE = Math.PI / 2;
const CAMERA_SWAY_IDLE_DELAY = 700;
const CAMERA_SWAY_FADE_SECONDS = 0.5;
const MIN_POLAR_ANGLE = 0.25;
const MAX_POLAR_ANGLE = Math.PI - MIN_POLAR_ANGLE;

const KEYFRAMES: Record<PortfolioStep, { position: Vector3; target: Vector3; radius: number }> = {
  1: { position: new Vector3(5.35, 5.15, 9.1), target: new Vector3(0, 2.05, 0), radius: 4.75 },
  2: { position: new Vector3(3.2, 5.35, 10.8), target: new Vector3(0, 2.8, 0), radius: 5.65 },
  3: { position: new Vector3(2.7, 5.5, 9.2), target: new Vector3(...HUB_OVERVIEW_FRAME.center), radius: HUB_OVERVIEW_FRAME.radius },
  4: { position: new Vector3(3.3, 5.6, 8.8), target: new Vector3(...FAREWELL_FRAME.center), radius: FAREWELL_FRAME.radius },
};
const PROJECT_FRAMES = new Map(PROJECTS.map((project) => [project.id, {
  project,
  layout: getModuleLayout(project.id),
  extraction: getExtraction(project),
  explodeOffset: getExplodeOffset(project),
}]));

export const INITIAL_CAMERA_POSITION = KEYFRAMES[1].position.toArray();

function dampVector(value: Vector3, goal: Vector3, speed: number, delta: number) {
  value.set(
    MathUtils.damp(value.x, goal.x, speed, delta),
    MathUtils.damp(value.y, goal.y, speed, delta),
    MathUtils.damp(value.z, goal.z, speed, delta),
  );
}

function setCameraFrame(
  state: PortfolioState, aspect: number, halfFov: number,
  position: Vector3, target: Vector3, offset: Vector3,
) {
  const { activeStep: step, isExploded: exploded } = state;
  const keyframe = KEYFRAMES[step];
  const projectFrame = step === 3 && state.selectedProjectId
    ? PROJECT_FRAMES.get(state.selectedProjectId)
    : undefined;
  position.copy(keyframe.position).sub(keyframe.target);
  target.copy(keyframe.target);
  let radius = keyframe.radius;

  if (step === 3) {
    if (exploded) {
      target.set(...HUB_EXPLODED_FRAME.center);
      radius = HUB_EXPLODED_FRAME.radius;
    }
    if (projectFrame) {
      const { project, layout, extraction, explodeOffset } = projectFrame;
      target.set(...project.gridSlot).add(offset.set(...layout.frameCenter));
      target.add(offset.set(...extraction));
      if (exploded) target.add(offset.set(...explodeOffset));
      target.y += HUB_BASE_Y;
      position.set(...project.focusOffset);
      position.y = Math.max(1.35, position.y);
      radius = layout.frameRadius + (exploded ? 0.3 : 0);
    }
  } else if (exploded && step < 3) {
    target.y += step === 2 ? 0.95 : 0.45;
    radius += step === 2 ? 0.95 : 0.55;
  }

  // Fit the bounding sphere on both axes, with room for cards and touch viewports.
  const padding = window.innerWidth < 1024 ? 1.18 : 1.10;
  const limitingAngle = Math.atan(Math.tan(halfFov) * Math.min(1, aspect));
  position.setLength((radius * padding) / Math.sin(limitingAngle));
  position.add(target);
}

export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const renderCamera = useThree((state) => state.camera);
  const orbitCamera = useMemo(() => renderCamera.clone(), [renderCamera]);
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const sway = useRef({
    dragging: false,
    resumeAt: 0,
    fadeTime: 0,
    offset: new Vector3(),
    spherical: new Spherical(),
  }).current;
  const motion = useRef({
    position: KEYFRAMES[1].position.clone(),
    target: KEYFRAMES[1].target.clone(),
    lookAt: KEYFRAMES[1].target.clone(),
    goalPosition: new Vector3(),
    goalTarget: new Vector3(),
    offset: new Vector3(),
    previousTarget: new Vector3(),
    savedPosition: new Vector3(),
    resetTick: 0,
    step: null as PortfolioStep | null,
  }).current;

  useFrame(({ camera, size }, frameDelta) => {
    const orbit = controls.current;
    if (!orbit) return;
    const state = usePortfolioStore.getState();
    const delta = Math.min(frameDelta, 0.05);
    const { activeStep } = state;
    const aspect = Math.max(0.05, size.width / Math.max(size.height, 1));
    if (camera instanceof PerspectiveCamera && Math.abs(camera.aspect - aspect) > 1e-4) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    const halfFov = MathUtils.degToRad(camera instanceof PerspectiveCamera ? camera.getEffectiveFOV() : 40) / 2;
    const {
      position, target, goalPosition, goalTarget, offset,
      lookAt, previousTarget, savedPosition,
    } = motion;
    setCameraFrame(state, aspect, halfFov, goalPosition, goalTarget, offset);

    const changedStep = motion.step !== activeStep;
    previousTarget.copy(target);
    const previousDistance = position.distanceTo(target);
    if (changedStep) {
      // The camera and the exclusive scene switch on the same frame.
      position.copy(goalPosition);
      target.copy(goalTarget);
    } else {
      dampVector(position, goalPosition, 5, delta);
      dampVector(target, goalTarget, 5, delta);
    }

    const reset = motion.resetTick !== state.cameraResetTick;
    if (changedStep || reset || (orbit.enabled && !state.isOrbitEnabled)) {
      // Drain residual drag momentum without displacing the current view.
      savedPosition.copy(orbitCamera.position);
      orbit.enableDamping = false;
      orbit.update();
      orbit.enableDamping = true;
      orbitCamera.position.copy(savedPosition);
    }
    if (!state.isOrbitEnabled && sway.dragging) {
      sway.dragging = false;
      sway.resumeAt = performance.now() + CAMERA_SWAY_IDLE_DELAY;
    }
    motion.step = activeStep;
    motion.resetTick = state.cameraResetTick;
    orbit.enabled = state.isOrbitEnabled;

    if (changedStep) {
      orbitCamera.position.copy(position);
      lookAt.copy(target);
      orbitCamera.lookAt(lookAt);
    } else if (orbit.enabled) {
      orbitCamera.position.sub(lookAt).multiplyScalar(position.distanceTo(target) / previousDistance);
      lookAt.add(target).sub(previousTarget);
      orbitCamera.position.add(lookAt);
    } else {
      dampVector(orbitCamera.position, position, 8, delta);
      dampVector(lookAt, target, 8, delta);
      orbitCamera.lookAt(lookAt);
    }
    orbit.target.copy(lookAt);
  }, -2);

  // Drei updates the orbit camera at priority -1. Only the rendered camera gets the sway.
  useFrame(({ camera, clock }, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    camera.position.copy(orbitCamera.position);
    camera.quaternion.copy(orbitCamera.quaternion);
    if (reducedMotion.matches || sway.dragging || performance.now() < sway.resumeAt) {
      sway.fadeTime = 0;
      return;
    }
    sway.fadeTime = Math.min(sway.fadeTime + delta, CAMERA_SWAY_FADE_SECONDS);
    const weight = MathUtils.smoothstep(sway.fadeTime, 0, CAMERA_SWAY_FADE_SECONDS);

    const phase = clock.elapsedTime * CAMERA_SWAY_SPEED;
    const { spherical, offset } = sway;
    spherical.setFromVector3(offset.copy(orbitCamera.position).sub(orbit.target));
    spherical.theta += Math.sin(phase) * CAMERA_SWAY_YAW * weight;
    spherical.phi = MathUtils.clamp(
      spherical.phi - Math.sin(phase + CAMERA_SWAY_PITCH_PHASE) * CAMERA_SWAY_PITCH * weight,
      orbit.minPolarAngle, orbit.maxPolarAngle,
    );
    camera.position.setFromSpherical(spherical).add(orbit.target);
    camera.lookAt(orbit.target);
  });

  return (
    <OrbitControls
      ref={controls}
      camera={orbitCamera}
      domElement={canvas}
      onStart={() => {
        if (sway.dragging) return;
        // Start dragging from the pose already on screen, including its current sway.
        orbitCamera.position.copy(renderCamera.position);
        orbitCamera.quaternion.copy(renderCamera.quaternion);
        sway.dragging = true;
        sway.fadeTime = 0;
      }}
      onEnd={() => {
        if (!sway.dragging) return;
        sway.dragging = false;
        sway.resumeAt = performance.now() + CAMERA_SWAY_IDLE_DELAY;
      }}
      enabled={false}
      enableDamping
      dampingFactor={0.06}
      enableZoom={false}
      enablePan={false}
      minPolarAngle={MIN_POLAR_ANGLE}
      maxPolarAngle={MAX_POLAR_ANGLE}
    />
  );
}
