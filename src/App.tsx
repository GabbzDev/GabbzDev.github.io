import { useRef } from 'react';
import { FixedHeader } from './components/layout/FixedHeader';
import { StepBadge } from './components/layout/StepBadge';
import { PROFILE } from './data/profile';
import { useScrollSync } from './hooks/useScrollSync';
import { StageCanvas } from './scene/StageCanvas';

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { activeAnchor, navigate } = useScrollSync(mainRef, stageRef);

  return (
    <>
      <div className="studio-stage pointer-events-none fixed inset-0 z-0">
        <div ref={stageRef} className="stage-art pointer-events-auto absolute left-1/2 top-0">
          <StageCanvas />
        </div>
      </div>
      <FixedHeader activeAnchor={activeAnchor} navigate={navigate} />
      <main ref={mainRef} className="pointer-events-none relative z-10">
        <section id="inicio" data-step="1" className="chapter-shell min-h-[135vh] text-center">
          <StepBadge step={1} label="ENGENHARIA DE SOFTWARE" />
          <h1 className="chapter-title mt-4">{PROFILE.hero.title}</h1>
          <p className="mt-4 text-ink-secondary">{PROFILE.hero.subtitle}</p>
          <div data-stage-window className="stage-window mx-auto max-w-2xl" />
        </section>
      </main>
    </>
  );
}
