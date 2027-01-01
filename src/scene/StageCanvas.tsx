import { Component, Suspense, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Environment, Lightformer, useProgress } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useTranslations } from '../i18n/useTranslations';
import { usePortfolioStore } from '../store/usePortfolioStore';
import type { PortfolioStep } from '../store/usePortfolioStore';
import { AnimationStepContext, keepShadowsFresh, prefersReducedMotion, shadowActivity } from './motion/motion';
import { CameraRig, INITIAL_CAMERA_POSITION } from './CameraRig';
import { getAbsImperfectionMaps } from './primitives/absImperfections';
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

/** Seconds a scene takes to fade and grow in, right after `useScrollSync` fades the previous one out. */
const ENTRY_TIME = 0.22;
const ENTRY_SCALE = 0.93;

function StageSection({ step, children }: { step: PortfolioStep; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const initiallyActive = useRef(usePortfolioStore.getState().activeStep === step).current;
  const entry = useRef(initiallyActive ? ENTRY_TIME : 0);

  useFrame(({ gl }, delta) => {
    const node = group.current;
    if (!node) return;
    const active = usePortfolioStore.getState().activeStep === step;
    const entering = active && !node.visible;
    node.visible = active;
    if (!active) return;
    if (entering) entry.current = 0;
    else if (entry.current >= ENTRY_TIME) return;
    else entry.current = Math.min(ENTRY_TIME, entry.current + Math.min(delta, 0.05));
    if (prefersReducedMotion()) entry.current = ENTRY_TIME;

    const progress = 1 - (1 - entry.current / ENTRY_TIME) ** 3;
    node.scale.setScalar(THREE.MathUtils.lerp(ENTRY_SCALE, 1, progress));
    // The canvas is transparent, so fading the element costs nothing in the materials.
    gl.domElement.style.opacity = String(progress);
    keepShadowsFresh();
  }, -1.75);

  return (
    <AnimationStepContext.Provider value={step}>
      <group ref={group} visible={initiallyActive} userData={{ portfolioStep: step }}>
        {children}
      </group>
    </AnimationStepContext.Provider>
  );
}

function loadsFinished({ active, progress, loaded, total }: ReturnType<typeof useProgress.getState>) {
  return !active && (progress === 100 || loaded === total);
}

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'clearcoatRoughnessMap',
  'metalnessMap',
  'emissiveMap',
  'bumpMap',
  'alphaMap',
  'aoMap',
] as const;

type TroikaTextObject = THREE.Object3D & {
  sync?: (callback?: () => void) => void;
  textRenderInfo?: unknown;
};

function syncTroikaTexts(root: THREE.Object3D): Promise<void> {
  const pending: Promise<void>[] = [];
  root.traverse((node) => {
    const textNode = node as TroikaTextObject;
    if (typeof textNode.sync !== 'function') return;
    if (textNode.textRenderInfo) return;
    pending.push(
      new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 600);
        textNode.sync?.(() => {
          window.clearTimeout(timeout);
          resolve();
        });
      }),
    );
  });
  return pending.length > 0 ? Promise.all(pending).then(() => undefined) : Promise.resolve();
}

function warmUpSceneTextures(gl: THREE.WebGLRenderer, root: THREE.Scene) {
  const textures = new Set<THREE.Texture>();
  for (const surface of ['procedural', 'minifig'] as const) {
    const { roughnessMap, bumpMap } = getAbsImperfectionMaps(surface);
    if (roughnessMap) textures.add(roughnessMap);
    if (bumpMap) textures.add(bumpMap);
  }
  if (root.environment) textures.add(root.environment);
  if (root.background instanceof THREE.Texture) textures.add(root.background);

  root.traverse((node) => {
    const rawMaterial = (node as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!rawMaterial) return;
    const list = Array.isArray(rawMaterial) ? rawMaterial : [rawMaterial];
    for (const material of list) {
      const record = material as unknown as Record<string, unknown>;
      for (const slot of TEXTURE_SLOTS) {
        const candidate = record[slot];
        if (candidate instanceof THREE.Texture) textures.add(candidate);
      }
    }
  });

  for (const texture of textures) {
    gl.initTexture(texture);
  }
}

function SceneReadiness() {
  const assetsReady = useProgress(loadsFinished);
  const { gl, scene, camera, size } = useThree();
  const { width, height } = size;

  useEffect(() => {
    if (!assetsReady || width <= 0 || height <= 0 || usePortfolioStore.getState().isSceneReady) return;

    let cancelled = false;
    let frame: number | undefined;
    const perspective = camera as THREE.PerspectiveCamera;

    const syncProjectionAndCompile = () => {
      if (cancelled || !loadsFinished(useProgress.getState())) return false;
      gl.setSize(width, height, false);
      perspective.aspect = width / height;
      perspective.updateProjectionMatrix();
      const sections = scene.children.filter((child) => child.userData.portfolioStep);
      const visibility = sections.map((section) => section.visible);
      try {
        // Upload all procedural/GLTF textures up front behind the preloader overlay.
        warmUpSceneTextures(gl, scene);

        // Lights and hidden sub-assemblies (e.g. project layer/connector pins, dimmable modules,
        // Troika SDF labels) differ per section. Temporarily reveal hidden descendants per section
        // so all VBOs, textures and shader variants compile before the first user interaction.
        for (const section of sections) {
          for (const child of sections) child.visible = child === section;

          const hiddenNodes: THREE.Object3D[] = [];
          const hiddenMaterials: THREE.Material[] = [];
          section.traverse((node) => {
            if (node !== section && !node.visible) {
              hiddenNodes.push(node);
              node.visible = true;
            }
            const rawMaterial = (node as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
            if (!rawMaterial) return;
            for (const mat of Array.isArray(rawMaterial) ? rawMaterial : [rawMaterial]) {
              if (!mat.visible) {
                hiddenMaterials.push(mat);
                mat.visible = true;
              }
            }
          });

          try {
            gl.compile(scene, camera);
            gl.shadowMap.needsUpdate = true;
            gl.render(scene, camera);
          } finally {
            for (const node of hiddenNodes) node.visible = false;
            for (const mat of hiddenMaterials) mat.visible = false;
          }
        }
      } catch (error) {
        console.error('Failed to compile the initial WebGL scene', error);
        return false;
      } finally {
        sections.forEach((section, index) => { section.visible = visibility[index]; });
        gl.shadowMap.needsUpdate = true;
        // Render 1 clean initial frame with the actual active section visibility restored.
        gl.render(scene, camera);
      }
      return true;
    };

    const isAspectAligned = () => {
      const { clientWidth, clientHeight } = gl.domElement;
      if (clientWidth <= 0 || clientHeight <= 0) return false;
      return Math.abs(clientWidth / clientHeight - perspective.aspect) < 0.01;
    };

    void Promise.all([document.fonts.ready, syncTroikaTexts(scene)]).then(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        if (!syncProjectionAndCompile()) return;

        let stableFrames = 0;
        const waitStableFrames = () => {
          if (cancelled || !loadsFinished(useProgress.getState())) return;
          if (isAspectAligned()) {
            stableFrames += 1;
          } else {
            gl.setSize(width, height, false);
            perspective.aspect = width / height;
            perspective.updateProjectionMatrix();
            stableFrames = 0;
          }

          if (stableFrames >= 3) {
            usePortfolioStore.getState().setSceneReady(true);
            return;
          }
          frame = requestAnimationFrame(waitStableFrames);
        };

        frame = requestAnimationFrame(waitStableFrames);
      });
    });

    return () => {
      cancelled = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [assetsReady, camera, gl, height, scene, width]);

  return null;
}

const white = new THREE.Color('#ffffff');
const sky = new THREE.Color('#111824');
const dayGround = new THREE.Color('#dde3ee');
const ground = new THREE.Color('#04060A');
const moon = new THREE.Color('#6C7E99');
const dayContact = new THREE.Color('#747980');
const contact = new THREE.Color('#020305');
const shadowFootprints = [
  [8.9, 6.8], [10, 6.7], [9.9, 9.9], [7.8, 7.8],
] as const;

function makeContactTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot((x + 0.5) * 2 / size - 1, (y + 0.5) * 2 / size - 1);
      const alpha = 1 - THREE.MathUtils.smoothstep(distance, 0.12, 0.95);
      pixels[(y * size + x) * 4 + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const contactTexture = makeContactTexture();

function StudioLights() {
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const ambient = useRef<THREE.AmbientLight>(null!);
  const key = useRef<THREE.DirectionalLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);
  const shadowPlane = useRef<THREE.Mesh>(null!);
  const shadowMaterial = useRef<THREE.MeshBasicMaterial>(null!);
  const blend = useRef(usePortfolioStore.getState().theme === 'dark' ? 1 : 0);
  const lastShadow = useRef({ time: -1, step: 0 });

  useFrame(({ clock, gl, scene }, delta) => {
    const { activeStep, theme } = usePortfolioStore.getState();
    // Every frame while something is assembling or snapping; 12 Hz for idle micro-motion.
    const shadowTime = performance.now() < shadowActivity.until
      ? clock.elapsedTime : Math.floor(clock.elapsedTime * 12) / 12;
    const shadow = lastShadow.current;
    if (shadow.time !== shadowTime || shadow.step !== activeStep) {
      gl.shadowMap.needsUpdate = true;
      shadow.time = shadowTime;
      shadow.step = activeStep;
      const footprint = shadowFootprints[activeStep - 1];
      shadowPlane.current.scale.set(footprint[0], footprint[1], 1);
    }

    const target = theme === 'dark' ? 1 : 0;
    const t = THREE.MathUtils.damp(blend.current, target, 10, delta);
    blend.current = Math.abs(t - target) < 0.001 ? target : t;
    const mix = blend.current;
    hemi.current.color.lerpColors(white, sky, mix);
    hemi.current.intensity = THREE.MathUtils.lerp(1.2, 1.05, mix);
    hemi.current.groundColor.lerpColors(dayGround, ground, mix);
    ambient.current.color.lerpColors(white, sky, mix);
    ambient.current.intensity = THREE.MathUtils.lerp(0.03, 0.48, mix);
    key.current.color.lerpColors(white, moon, mix);
    key.current.intensity = THREE.MathUtils.lerp(2.15, 0.88, mix);
    fill.current.intensity = THREE.MathUtils.lerp(0.75, 0.25, mix);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.65, 0.28, mix);
    shadowMaterial.current.color.lerpColors(dayContact, contact, mix);
    shadowMaterial.current.opacity = THREE.MathUtils.lerp(0.26, 0.48, mix);
  });

  return (
    <>
      <ambientLight ref={ambient} />
      <hemisphereLight ref={hemi} args={['#ffffff', '#dde3ee', 1.2]} />
      <directionalLight ref={key}
        position={[-4.5, 8, 5.5]}
        intensity={2.15}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-normalBias={0.025}
        shadow-bias={-0.00018}
      />
      <directionalLight ref={fill} position={[5, 4, -3]} color="#d7e7ff" intensity={0.75} />
      <mesh ref={shadowPlane} position-y={-0.01} rotation-x={-Math.PI / 2}>
        <planeGeometry />
        <meshBasicMaterial ref={shadowMaterial} map={contactTexture} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

/** Close-ups run past the canvas: the edges dissolve into the page instead of ending in a straight cut. */
const EDGE_FADE = {
  maskImage: ['right', 'bottom'].map((side) => `linear-gradient(to ${side}, transparent, #000 6%, #000 94%, transparent)`).join(', '),
  maskComposite: 'intersect',
};

function StageContent() {
  const orbit = usePortfolioStore((state) => state.isOrbitEnabled);

  return (
    <div className="relative h-full w-full transition-none" style={EDGE_FADE} data-orbit={orbit}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        resize={{ debounce: 0, scroll: false }}
        camera={{ position: INITIAL_CAMERA_POSITION, fov: 40, near: 0.1, far: 100 }}
        gl={{
          powerPreference: 'high-performance',
          antialias: true,
          // No scene background: the page backdrop (.studio-stage) shows through in both themes.
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => { gl.shadowMap.autoUpdate = false; }}
      >
        <Suspense fallback={null}>
          <Environment resolution={128} environmentIntensity={0.65}>
            <Lightformer position={[-4, 6, 5]} target={[0, 0, 0]} scale={6} intensity={2} />
            <Lightformer position={[4, 4, -4]} target={[0, 0, 0]} scale={5} intensity={1} />
          </Environment>

          <StudioLights />

          <CameraRig />
          <StageSection step={1}><HeroScene /></StageSection>
          <StageSection step={2}><StackTowerScene /></StageSection>
          <StageSection step={3}><ProjectHubScene /></StageSection>
          <StageSection step={4}><TimelineScene /></StageSection>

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
