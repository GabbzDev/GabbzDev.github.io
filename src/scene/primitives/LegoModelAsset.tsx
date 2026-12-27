import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import { AnimationMixer, Box3, Group, LoopRepeat, MathUtils, MeshPhysicalMaterial, MeshStandardMaterial, Vector3 } from 'three';
import type { AnimationAction, Material, Mesh, Object3D } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { prefersReducedMotion, useStopMotionFrame } from '../animation/stopMotion';
import { configureModelLoader } from '../models/loadModel';
import type { MinifigAbsFinish } from './legoMetrics';

export interface LegoModelAssetProps {
  url: string;
  isExploded?: boolean;
  animationName?: string;
  absFinish?: MinifigAbsFinish;
}

const projectAbsMaps: Material['onBeforeCompile'] = (shader) => {
  // Hair, hands and sleeves can lack TEXCOORD_0. Project only the ABS maps in local space.
  shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
    #include <uv_vertex>
    vec2 absUv = (position.xy + position.z * vec2(0.41, 0.57)) * 0.072 + 0.5;
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv = absUv;
    #endif
    #ifdef USE_CLEARCOAT_ROUGHNESSMAP
      vClearcoatRoughnessMapUv = absUv;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv = absUv;
    #endif
  `);
};

function prepareModel(scene: Group, absFinish?: LegoModelAssetProps['absFinish']) {
  const model = clone(scene);
  const materials = new Set<Material>();
  const clones = new Map<Material, Material>();
  const projectedClones = new Map<Material, Material>();
  const parts: { part: Object3D; parent: Object3D }[] = [];
  const cloneMaterial = (original: Material, projectMaps: boolean) => {
    const cache = projectMaps ? projectedClones : clones;
    const existing = cache.get(original);
    if (existing) return existing;
    const material = original.clone();
    if (absFinish && material instanceof MeshStandardMaterial && !material.emissiveMap
      && material.emissive.r === 0 && material.emissive.g === 0 && material.emissive.b === 0) {
      // Preserve material.map (face/outfit albedo textures) untouched; apply only roughness/clearcoat/normal maps.
      const { roughnessMap, clearcoatRoughnessMap, normalMap, normalScale } = absFinish;
      if (roughnessMap) {
        material.roughnessMap = roughnessMap;
        material.roughness = absFinish.roughness;
        if (material instanceof MeshPhysicalMaterial) {
          material.clearcoat = absFinish.clearcoat;
          material.clearcoatRoughnessMap = clearcoatRoughnessMap;
          material.clearcoatRoughness = absFinish.clearcoatRoughness;
        }
      }
      if (normalMap) {
        material.bumpMap = null;
        material.normalMap = normalMap;
        material.normalScale.copy(normalScale);
      }
      if (projectMaps && (roughnessMap || normalMap)) {
        material.onBeforeCompile = projectAbsMaps;
        material.customProgramCacheKey = () => 'minifig-projected-abs';
      }
      material.needsUpdate = true;
    }
    cache.set(original, material);
    materials.add(material);
    return material;
  };

  model.traverse((node) => {
    if (node.parent && node.name.startsWith('part_')) parts.push({ part: node, parent: node.parent });
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const projectMaps = absFinish !== undefined && !mesh.geometry.hasAttribute('uv');
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map((material) => cloneMaterial(material, projectMaps))
      : cloneMaterial(mesh.material, projectMaps);
  });

  if (parts.length === 0) return { model, materials, offsets: [] };

  const bounds = new Box3().setFromObject(model);
  const center = bounds.getCenter(new Vector3());
  const distance = Math.max(bounds.getSize(new Vector3()).length() * 0.18, 0.1);
  const offsets = parts.map(({ part, parent }) => {
    const origin = part.getWorldPosition(new Vector3());
    const partBounds = new Box3().setFromObject(part);
    const direction = (partBounds.isEmpty() ? origin.clone() : partBounds.getCenter(new Vector3()))
      .sub(center);
    if (direction.lengthSq() < 1e-8) direction.set(0, 1, 0);
    const target = direction.normalize().multiplyScalar(distance).add(origin);
    const offset = parent.worldToLocal(target).sub(parent.worldToLocal(origin));

    // Keep the radial offset separate from any location track targeting the original node.
    const pivot = new Group();
    parent.add(pivot);
    pivot.add(part);
    return { pivot, offset };
  });

  return { model, materials, offsets };
}

export default function LegoModelAsset({ url, isExploded, animationName, absFinish }: LegoModelAssetProps) {
  const { scene, animations } = useGLTF(url, false, false, configureModelLoader);
  const { model, materials, offsets } = useMemo(() => prepareModel(scene, absFinish), [scene, absFinish]);
  const mixer = useMemo(() => new AnimationMixer(model), [model]);
  const clip = animations.find((animation) => animation.name === animationName) ?? animations[0];
  const currentAction = useRef<AnimationAction | null>(null);
  const separation = useRef(0);

  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);
  useEffect(() => () => {
    mixer.stopAllAction();
    mixer.uncacheRoot(model);
    currentAction.current = null;
  }, [mixer, model]);

  useEffect(() => {
    if (!clip) return;
    const previous = currentAction.current;
    const action = mixer.clipAction(clip).reset().setLoop(LoopRepeat, Infinity).play();
    if (previous && previous !== action) {
      if (prefersReducedMotion()) previous.stop();
      else previous.crossFadeTo(action, 0.2, false);
    }
    currentAction.current = action;
    mixer.update(0);
  }, [clip, mixer]);

  useStopMotionFrame((_, delta, reduced) => {
    if (!reduced && delta > 0 && currentAction.current) mixer.update(delta);
    if (offsets.length === 0) return;
    const target = isExploded ? 1 : 0;
    const next = reduced ? target : MathUtils.damp(separation.current, target, 9, delta);
    separation.current = Math.abs(next - target) < 0.002 ? target : next;
    for (const { pivot, offset } of offsets) {
      pivot.position.copy(offset).multiplyScalar(separation.current);
    }
  });

  return <primitive object={model} />;
}
