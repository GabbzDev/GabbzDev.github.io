import { Component, lazy, Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { resolveModelUrl } from '../models/loadModel';
import { MINIFIG_MODEL_PATH } from '../models/registry';
import type { LegoModelAssetProps } from './LegoModelAsset';
import { MINIFIG_ABS_BUMP_SCALE } from './legoMetrics';

const LegoModelAsset = lazy(() => import('./LegoModelAsset'));

interface LegoModelSlotProps extends Omit<LegoModelAssetProps, 'url' | 'absBumpScale'> {
  modelPath?: string;
  fallback: ReactNode;
  scale?: number | [number, number, number];
  position?: [number, number, number];
}

class ModelErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const pendingChecks = new Map<string, Promise<boolean>>();

function checkModel(url: string) {
  const pending = pendingChecks.get(url);
  if (pending) return pending;

  // Ignore HTML responses from hosts that rewrite missing assets to the SPA entry point.
  const check = fetch(url, { method: 'HEAD' })
    .then((response) => response.ok && !response.headers.get('content-type')?.includes('text/html'))
    .catch(() => false)
    .finally(() => pendingChecks.delete(url));
  pendingChecks.set(url, check);
  return check;
}

function CheckedModel({ fallback, ...props }: LegoModelAssetProps & { fallback: ReactNode }) {
  const [available, setAvailable] = useState(false);
  const { url } = props;

  useEffect(() => {
    let mounted = true;
    void checkModel(url).then((exists) => {
      if (mounted) setAvailable(exists);
    });
    return () => { mounted = false; };
  }, [url]);

  if (!available) return <>{fallback}</>;

  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LegoModelAsset {...props} />
      </Suspense>
    </ModelErrorBoundary>
  );
}

export function LegoModelSlot({ modelPath, fallback, scale, position, ...props }: LegoModelSlotProps) {
  const url = modelPath && resolveModelUrl(modelPath);
  let content = fallback;
  if (url && modelPath === MINIFIG_MODEL_PATH) {
    // The Canvas waits for this asset to mount before compiling the scene.
    content = (
      <ModelErrorBoundary fallback={fallback}>
        <LegoModelAsset url={url} absBumpScale={MINIFIG_ABS_BUMP_SCALE} {...props} />
      </ModelErrorBoundary>
    );
  } else if (url) {
    content = <CheckedModel key={url} url={url} fallback={fallback} {...props} />;
  }
  return scale !== undefined || position !== undefined
    ? <group scale={scale} position={position}>{content}</group>
    : <>{content}</>;
}
