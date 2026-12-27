import { Component, lazy, Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { LegoModelAssetProps } from './LegoModelAsset';

const LegoModelAsset = lazy(() => import('./LegoModelAsset'));

interface LegoModelSlotProps extends Omit<LegoModelAssetProps, 'url'> {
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

function resolveModelUrl(path: string) {
  try {
    const base = new URL(import.meta.env.BASE_URL, document.baseURI);
    const url = new URL(path.replace(/^\/+/, ''), base);
    if (url.origin === base.origin && url.pathname.startsWith(base.pathname)) return url.href;
  } catch {
    return undefined;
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
  const content = url
    ? <CheckedModel key={url} url={url} fallback={fallback} {...props} />
    : fallback;
  return scale !== undefined || position !== undefined
    ? <group scale={scale} position={position}>{content}</group>
    : <>{content}</>;
}
