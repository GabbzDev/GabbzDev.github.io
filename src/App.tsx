import { useRef } from 'react';
import { FixedHeader } from './components/layout/FixedHeader';
import { Step01Hero } from './components/sections/Step01Hero';
import { Step02Stack } from './components/sections/Step02Stack';
import { Step03Projects } from './components/sections/Step03Projects';
import { Step04ExperienceContact } from './components/sections/Step04ExperienceContact';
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
        <Step01Hero navigate={navigate} />
        <Step02Stack />
        <Step03Projects />
        <Step04ExperienceContact />
      </main>
    </>
  );
}
