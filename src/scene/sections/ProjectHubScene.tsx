import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { useStopMotionFrame } from '../animation/stopMotion';
import { useRef } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { Group } from 'three';
import type { ThreeElements } from '@react-three/fiber';
import { PROJECTS } from '../../data/projects';
import type { PortfolioState } from '../../store/usePortfolioStore';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { AutoCutModule } from '../modules/AutoCutModule';
import { ExpansionSlotModule } from '../modules/ExpansionSlotModule';
import { ModuleShell } from '../modules/ModuleShell';
import { PortablePenguinModule } from '../modules/PortablePenguinModule';
import { RoundBaseplate } from '../modules/RoundBaseplate';
import { SmpCombatModule } from '../modules/SmpCombatModule';
import { HUB_BASE_Y } from '../modules/moduleLayout';
import type { ModuleProps } from '../modules/moduleLayout';
import { LegoModelSlot } from '../primitives/LegoModelSlot';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { snapOffset, useAssemblyTime } from './assemblyMotion';

const MODULE_BUILDERS: Record<string, ComponentType<ModuleProps>> = {
  'portable-penguin': PortablePenguinModule,
  'auto-cut-pipeline': AutoCutModule,
  'smp-combat-system': SmpCombatModule,
  'expansion-slot': ExpansionSlotModule,
};

function pauseBaseplate({ activeStep, selectedProjectId, isOrbitEnabled }: PortfolioState) {
  return activeStep !== 3 || selectedProjectId !== null || isOrbitEnabled;
}

/** Data-driven fallback so a new entry in `projects.ts` still shows up as a placeholder block. */
function GenericModule({ project }: ModuleProps) {
  return <ProceduralBrick width={2} depth={2} color={project.color} ghost={project.status === 'coming-soon'} />;
}

function ProjectModel({ project, fallback }: ModuleProps & { fallback: ReactNode }) {
  const isExploded = usePortfolioStore((state) => state.activeStep === 3 && state.isExploded);
  return <LegoModelSlot modelPath={project.modelPath} isExploded={isExploded} fallback={fallback} />;
}

export function ProjectHubScene(props: ThreeElements['group']) {
  const clock = useAssemblyTime(3);
  const baseplate = useRef<Group>(null);

  useStopMotionFrame(() => {
    // The baseplate rises into place first; modules then drop onto its studs in cascade.
    if (baseplate.current) baseplate.current.position.y = snapOffset(clock.current, 0, -2.2, 0.6, 0);
  });

  return (
    <group {...props} position-y={HUB_BASE_Y}>
      <group ref={baseplate} position-y={-2.2}>
        <LegoLightFixture variant="flood" position={[2.65, 0, 1.85]} rotation-y={-0.6} power={13} />
        <LegoLightFixture variant="flood" position={[-2.82, 0, 1.65]} rotation-y={2.65} power={13} />
        <RoundBaseplate outerRadius={4.1} upperRadius={3.55} studRadius={3.3} pauseWhen={pauseBaseplate} />
      </group>
      {PROJECTS.map((project, order) => {
        const Module = MODULE_BUILDERS[project.id] ?? GenericModule;
        const procedural = <Module project={project} />;
        return (
          <ModuleShell key={project.id} project={project} order={order} clock={clock}>
            {project.modelPath ? <ProjectModel project={project} fallback={procedural} /> : procedural}
          </ModuleShell>
        );
      })}
    </group>
  );
}
