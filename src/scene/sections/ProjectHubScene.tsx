import { useMemo, useRef } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { Group } from 'three';
import type { ThreeElements } from '@react-three/fiber';
import { HUB_MODULES } from '../../data/projects';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { AutoCutModule } from '../modules/AutoCutModule';
import { ExpansionSlotModule } from '../modules/ExpansionSlotModule';
import { ModuleShell } from '../modules/ModuleShell';
import { PortablePenguinModule } from '../modules/PortablePenguinModule';
import { RoundBaseplate } from '../modules/RoundBaseplate';
import { SmpCombatModule } from '../modules/SmpCombatModule';
import { HUB_BASE_Y } from '../modules/moduleLayout';
import type { ModuleProps } from '../modules/moduleLayout';
import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { LegoModelSlot } from '../primitives/LegoModelSlot';
import { Build } from '../kit/Build';
import { C } from '../kit/palette';
import { moc, U } from '../kit/pieces';
import { snapPose, useAssemblyTime, useMotionFrame } from '../motion/motion';

const MODULE_BUILDERS: Record<string, ComponentType<ModuleProps>> = {
  'portable-penguin': PortablePenguinModule,
  'auto-cut-pipeline': AutoCutModule,
  'smp-combat-system': SmpCombatModule,
  'expansion-slot': ExpansionSlotModule,
};

const colorOf = (id: string) => HUB_MODULES.find((project) => project.id === id)?.color ?? C.lightGray;
/** Sector colours by quarter: +x, +z (front), -x, -z (back). */
const SECTORS = ['smp-combat-system', 'portable-penguin', 'expansion-slot', 'auto-cut-pipeline'].map(colorOf);
SECTORS[2] = C.yellow;

/** Each quarter of the rim carries a short run of its project's colour; dark tiles mark the borders. */
function sectorAccent(angle: number) {
  const quarter = angle / (Math.PI / 2);
  const offset = quarter - Math.round(quarter);
  if (Math.abs(offset) < 0.22) return SECTORS[Math.round(quarter) % 4];
  return Math.abs(Math.abs(offset) - 0.5) < 0.05 ? C.gunmetal : C.lightGray;
}

/** Corner brackets laid on the free studs around every sector, like parking marks. */
const MARKINGS = moc((m) => {
  const corner = (x: number, z: number, dx: 1 | -1, dz: 1 | -1, color: string) => {
    m.tile(dx > 0 ? x : x - 1, 0, dz > 0 ? z : z - 1, 1, 1, color);
    m.tile(dx > 0 ? x - 2 : x, 0, dz > 0 ? z : z - 1, 2, 1, color);
    m.tile(dx > 0 ? x : x - 1, 0, dz > 0 ? z - 2 : z, 1, 2, color);
  };
  const [smp, penguin, expansion, studio] = SECTORS;
  corner(5, 10, 1, 1, penguin);
  corner(-5, 10, -1, 1, penguin);
  corner(6, 6, -1, 1, smp);
  corner(-6, 6, 1, 1, expansion);
  m.tile(-8, 0, -7, 4, 1, studio).tile(4, 0, -7, 4, 1, studio);
  // Service walkway across the hub: bare tiles with a yellow centre line.
  for (let x = -4; x < 4; x += 2) m.tile(x, 0, -4, 2, 2, x % 4 ? C.lightGray : C.white);
});

/** Data-driven fallback so a new entry in `projects.ts` still shows up as a placeholder block. */
function GenericModule({ project }: ModuleProps) {
  const pieces = useMemo(() => moc((m) => {
    m.box(-4, 0, -4, 8, 3, 8, project.color).box(-2, 3, -2, 4, 3, 4, project.color);
  }), [project.color]);
  return <Build pieces={pieces} />;
}

function ProjectModel({ project, fallback }: ModuleProps & { fallback: ReactNode }) {
  const isExploded = usePortfolioStore((state) => state.activeStep === 3 && state.isExploded);
  return <LegoModelSlot modelPath={project.modelPath} isExploded={isExploded} fallback={fallback} />;
}

export function ProjectHubScene(props: ThreeElements['group']) {
  const clock = useAssemblyTime(3);
  const baseplate = useRef<Group>(null);

  useMotionFrame(() => {
    // The baseplate seats first; the modules are then built onto it layer by layer.
    if (baseplate.current) baseplate.current.position.y = snapPose(clock.current + 0.001, 0, -1.4).y;
  });

  return (
    <group {...props} position-y={HUB_BASE_Y}>
      <group ref={baseplate} position-y={-1.4}>
        {/* Stage floods on the rim, in the gaps between the front sector and the side ones. */}
        <LegoLightFixture variant="flood" position={[7.5 * U, 0, 14.5 * U]} rotation-y={-1.27} power={12} scale={0.85} />
        <LegoLightFixture variant="flood" position={[-7.5 * U, 0, 14.5 * U]} rotation-y={-1.87} power={12} scale={0.85} />
        <RoundBaseplate
          outerRadius={4.1}
          upperRadius={3.55}
          studRadius={3.3}
          notchOnSelect
          withInlay={false}
          accentAt={sectorAccent}
        />
        <Build pieces={MARKINGS} rigid />
      </group>
      {HUB_MODULES.map((project, order) => {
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
