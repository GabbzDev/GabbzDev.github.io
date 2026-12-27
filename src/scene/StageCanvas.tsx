import { Component, Suspense, useRef } from 'react';
import type { ReactNode } from 'react';
import { ContactShadows, Environment } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePortfolioStore } from '../store/usePortfolioStore';
import type { PortfolioStep } from '../store/usePortfolioStore';
import { CameraRig, INITIAL_CAMERA_POSITION } from './CameraRig';
import { HeroScene } from './sections/HeroScene';
import { ProjectHubScene } from './sections/ProjectHubScene';
import { StackTowerScene } from './sections/StackTowerScene';
import { TimelineScene } from './sections/TimelineScene';
import { getStageExitBlend } from './stageScroll';

class EnvironmentBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function StageSection({ step, children }: { step: PortfolioStep; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const initiallyActive = useRef(usePortfolioStore.getState().activeStep === step).current;

  useFrame((_, delta) => {
    if (!group.current) return;
    const state = usePortfolioStore.getState();
    const active = state.activeStep === step;
    const exit = active ? getStageExitBlend(state) : 0;
    const scale = THREE.MathUtils.damp(group.current.scale.x, active ? 1 - exit * 0.24 : 0, active ? 7 : 15, delta);
    const height = active ? -exit * 0.55 : step < state.activeStep ? -0.55 : 0.48;
    group.current.scale.setScalar(scale);
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, height, 8, delta);
    group.current.visible = scale > 0.025;
  }, -1.75);

  return (
    <group ref={group} visible={initiallyActive} scale={initiallyActive ? 1 : 0} position-y={initiallyActive ? 0 : 0.48}>
      {children}
    </group>
  );
}

export function StageCanvas() {
  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: INITIAL_CAMERA_POSITION, fov: 40, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#ffffff']} />
        <EnvironmentBoundary>
          <Suspense fallback={null}>
            <Environment preset="studio" environmentIntensity={0.65} />
          </Suspense>
        </EnvironmentBoundary>

        <hemisphereLight args={['#ffffff', '#dde3ee', 1.2]} />
        <directionalLight
          position={[-4.5, 8, 5.5]}
          intensity={2.15}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-normalBias={0.025}
          shadow-bias={-0.00018}
        />
        <directionalLight position={[5, 4, -3]} color="#d7e7ff" intensity={0.75} />

        <CameraRig />
        <StageSection step={1}><HeroScene /></StageSection>
        <StageSection step={2}><StackTowerScene /></StageSection>
        <StageSection step={3}><ProjectHubScene /></StageSection>
        <StageSection step={4}><TimelineScene /></StageSection>

        <ContactShadows position={[0, -0.01, 0]} opacity={0.34} scale={18} blur={2.2} far={6} />
      </Canvas>
    </div>
  );
}
