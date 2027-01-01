import { useEffect, useState } from 'react';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { LegoBrickIcon } from './LegoBrickIcon';
import './StudioPreloader.css';

const MINIMUM_MS = 400;
const TIMEOUT_MS = 5500;
const FADE_MS = 240;

function LoadingOverlay() {
  const locale = usePortfolioStore((state) => state.locale);
  const isSceneReady = usePortfolioStore((state) => state.isSceneReady);
  const finishPreloader = usePortfolioStore((state) => state.finishPreloader);
  const [reducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [minimumElapsed, setMinimumElapsed] = useState(reducedMotion);
  const [timedOut, setTimedOut] = useState(false);
  const fading = timedOut || (minimumElapsed && isSceneReady);

  useEffect(() => {
    const minimum = window.setTimeout(() => setMinimumElapsed(true), MINIMUM_MS);
    const deadline = window.setTimeout(() => setTimedOut(true), TIMEOUT_MS);
    return () => {
      window.clearTimeout(minimum);
      window.clearTimeout(deadline);
    };
  }, []);

  useEffect(() => {
    if (!fading) return;
    if (reducedMotion) {
      finishPreloader();
      return;
    }
    const fade = window.setTimeout(finishPreloader, FADE_MS);
    return () => window.clearTimeout(fade);
  }, [fading, finishPreloader, reducedMotion]);

  return (
    <div
      role="status"
      className="studio-preloader fixed inset-0 z-[9999] flex touch-none flex-col items-center justify-center bg-surface transition-opacity ease-out"
      style={{ opacity: fading ? 0 : 1, transitionDuration: `${FADE_MS}ms` }}
    >
      <div className="studio-preloader-stack" aria-hidden="true">
        <LegoBrickIcon variant="blue" className="studio-preloader-brick studio-preloader-brick--base" />
        <LegoBrickIcon variant="yellow" className="studio-preloader-brick studio-preloader-brick--middle" />
        <LegoBrickIcon variant="red" className="studio-preloader-brick studio-preloader-brick--top" />
      </div>
      <p className="mt-3 text-sm font-medium text-ink-secondary">
        {locale === 'pt' ? 'Montando estúdio…' : 'Building studio…'}
      </p>
    </div>
  );
}

export function StudioPreloader() {
  const visible = usePortfolioStore((state) => state.isPreloaderVisible);
  return visible ? <LoadingOverlay /> : null;
}
