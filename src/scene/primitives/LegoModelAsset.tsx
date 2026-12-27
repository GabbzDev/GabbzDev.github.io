import { useAnimations } from '@react-three/drei';
import { useFrame, useLoader } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Box3, Group, LoadingManager, LoopRepeat, MathUtils, Vector3 } from 'three';
import type { Material, Mesh, Object3D } from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import dracoDecoderUrl from 'three/addons/libs/draco/gltf/draco_decoder.js?url';
import dracoWasmUrl from 'three/addons/libs/draco/gltf/draco_decoder.wasm?url';
import dracoWrapperUrl from 'three/addons/libs/draco/gltf/draco_wasm_wrapper.js?url';

export interface LegoModelAssetProps {
  url: string;
  isExploded?: boolean;
  animationName?: string;
}

const decoderAssets: Record<string, string> = {
  'draco_decoder.js': dracoDecoderUrl,
  'draco_decoder.wasm': dracoWasmUrl,
  'draco_wasm_wrapper.js': dracoWrapperUrl,
};
const dracoManager = new LoadingManager().setURLModifier((name) => decoderAssets[name] ?? name);
const dracoLoader = new DRACOLoader(dracoManager);

function configureLoader(loader: GLTFLoader) {
  loader.setDRACOLoader(dracoLoader);
}

function prepareModel(scene: Group) {
  const model = clone(scene);
  const materials = new Map<Material, Material>();
  const parts: { part: Object3D; parent: Object3D }[] = [];
  const cloneMaterial = (original: Material) => {
    const existing = materials.get(original);
    if (existing) return existing;
    const material = original.clone();
    materials.set(original, material);
    return material;
  };

  model.traverse((node) => {
    if (node.parent && node.name.startsWith('part_')) parts.push({ part: node, parent: node.parent });
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(cloneMaterial)
      : cloneMaterial(mesh.material);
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

export default function LegoModelAsset({ url, isExploded, animationName }: LegoModelAssetProps) {
  const { scene, animations } = useLoader(GLTFLoader, url, configureLoader);
  const { model, materials, offsets } = useMemo(() => prepareModel(scene), [scene]);
  const { actions, names } = useAnimations(animations, model);
  const clipName = animationName && names.includes(animationName) ? animationName : names[0];
  const separation = useRef(0);

  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);
  useEffect(() => {
    if (clipName === undefined) return;
    const action = actions[clipName];
    if (!action) return;
    action.reset().setLoop(LoopRepeat, Infinity).fadeIn(0.2).play();
    return () => { action.fadeOut(0.2); };
  }, [actions, clipName]);

  useFrame((_, delta) => {
    if (offsets.length === 0) return;
    separation.current = MathUtils.damp(separation.current, isExploded ? 1 : 0, 7, delta);
    for (const { pivot, offset } of offsets) {
      pivot.position.copy(offset).multiplyScalar(separation.current);
    }
  });

  return <primitive object={model} />;
}
