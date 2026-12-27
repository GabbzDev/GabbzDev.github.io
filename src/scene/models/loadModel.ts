import { LoadingManager } from 'three';
import { DRACOLoader } from 'three-stdlib';
import type { GLTFLoader } from 'three-stdlib';
import dracoDecoderUrl from 'three/addons/libs/draco/gltf/draco_decoder.js?url';
import dracoWasmUrl from 'three/addons/libs/draco/gltf/draco_decoder.wasm?url';
import dracoWrapperUrl from 'three/addons/libs/draco/gltf/draco_wasm_wrapper.js?url';

const decoderAssets: Record<string, string> = {
  'draco_decoder.js': dracoDecoderUrl,
  'draco_decoder.wasm': dracoWasmUrl,
  'draco_wasm_wrapper.js': dracoWrapperUrl,
};

const dracoManager = new LoadingManager().setURLModifier((name) => decoderAssets[name] ?? name);
const dracoLoader = new DRACOLoader(dracoManager);

export function configureModelLoader(loader: GLTFLoader) {
  loader.setDRACOLoader(dracoLoader);
}

export function resolveModelUrl(path: string) {
  try {
    const base = new URL(import.meta.env.BASE_URL, document.baseURI);
    const url = new URL(path.replace(/^\/+/, ''), base);
    if (url.origin === base.origin && url.pathname.startsWith(base.pathname)) return url.href;
  } catch {
    return undefined;
  }
}
