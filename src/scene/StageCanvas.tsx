import { Component, Suspense, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { ContactShadows, Environment, Lightformer, useProgress } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useTranslations } from '../i18n/useTranslations';
import { usePortfolioStore } from '../store/usePortfolioStore';
import type { PortfolioStep } from '../store/usePortfolioStore';
import { CameraRig, INITIAL_CAMERA_POSITION } from './CameraRig';
import { HeroScene } from './sections/HeroScene';
import { ProjectHubScene } from './sections/ProjectHubScene';
import { StackTowerScene } from './sections/StackTowerScene';
import { TimelineScene } from './sections/TimelineScene';
class StageBoundary extends Component<{ children: ReactNode; fallbackText: string }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? (
      <p role="status" className="grid h-full place-items-center text-center text-sm text-ink-secondary">
        {this.props.fallbackText}
      </p>
    ) : this.props.children;
  }
}

function StageSection({ step, children }: { step: PortfolioStep; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const initiallyActive = useRef(usePortfolioStore.getState().activeStep === step).current;

  useFrame(() => {
    if (group.current) group.current.visible = usePortfolioStore.getState().activeStep === step;
  }, -1.75);

  return (
    <group ref={group} visible={initiallyActive}>
      {children}
    </group>
  );
}

function loadsFinished({ active, progress, loaded, total }: ReturnType<typeof useProgress.getState>) {
  return !active && (progress === 100 || loaded === total);
}

function SceneReadiness() {
  const assetsReady = useProgress(loadsFinished);
  const { gl, scene, camera, size } = useThree();
  const { width, height } = size;

  useEffect(() => {
    if (!assetsReady || width <= 0 || height <= 0 || usePortfolioStore.getState().isSceneReady) return;

    let cancelled = false;
    let frame: number | undefined;
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        if (!loadsFinished(useProgress.getState())) return;
        try {
          const perspective = camera as THREE.PerspectiveCamera;
          perspective.aspect = width / height;
          perspective.updateProjectionMatrix();
          gl.compile(scene, camera);
        } catch (error) {
          console.error('Failed to compile the initial WebGL scene', error);
          return;
        }

        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            if (loadsFinished(useProgress.getState())) usePortfolioStore.getState().setSceneReady(true);
          });
        });
      });
    });

    return () => {
      cancelled = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [assetsReady, camera, gl, height, scene, width]);

  return null;
}

function StageContent() {
  const orbit = usePortfolioStore((state) => state.isOrbitEnabled);

  return (
    <div className="fixed inset-0 h-full w-full transition-none" data-orbit={orbit}>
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
        <Suspense fallback={null}>
          <Environment resolution={128} environmentIntensity={0.65}>
            <Lightformer position={[-4, 6, 5]} target={[0, 0, 0]} scale={6} intensity={2} />
            <Lightformer position={[4, 4, -4]} target={[0, 0, 0]} scale={5} intensity={1} />
          </Environment>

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
          <SceneReadiness />
        </Suspense>
      </Canvas>
    </div>
  );
}

export function StageCanvas() {
  const { common } = useTranslations();
  return <StageBoundary fallbackText={common.webglFallback}><StageContent /></StageBoundary>;
}
