import { useFrame } from '@react-three/fiber';
import { createContext, useContext, useRef } from 'react';
import type { ReactNode } from 'react';
import type { Group } from 'three';
import type { ProjectModule } from '../../data/projects';
import { snapOffset } from '../sections/assemblyMotion';
import type { useAssemblyTime } from '../sections/assemblyMotion';
import { getModuleLayout } from './moduleLayout';

/**
 * Transient animation state shared between a module shell and the micro-animations of its
 * children. It is mutated in place every frame (never through React state).
 */
export interface ModuleMotion {
  /** 0..1 hover lift. */
  hover: number;
  /** 0..1 how far the module is extracted from the structure. */
  select: number;
  /** 0..1 how much the module is receded/desaturated because another one is selected. */
  dim: number;
  /** 0..1 exploded-view amount. */
  explode: number;
  /** 0..1 separation between detachable layers inside a module. */
  layer: number;
}

const IDLE_MOTION: ModuleMotion = {
  hover: 0, select: 0, dim: 0, explode: 0, layer: 0,
};

const ModuleMotionContext = createContext<ModuleMotion>(IDLE_MOTION);

export function useModuleMotion() {
  return useContext(ModuleMotionContext);
}

interface ModuleShellProps {
  project: ProjectModule;
  order: number;
  clock: ReturnType<typeof useAssemblyTime>;
  children: ReactNode;
}

export function ModuleShell({
  project, order, clock, children,
}: ModuleShellProps) {
  const group = useRef<Group>(null);
  const layout = getModuleLayout(project.id);
  const motion = useRef<ModuleMotion>({ ...IDLE_MOTION }).current;
  const [slotX, slotY, slotZ] = project.gridSlot;
  const drop = 3.2 + order * 0.45;

  useFrame(() => {
    if (!group.current) return;
    group.current.position.set(
      slotX,
      slotY + snapOffset(clock.current, 0.62 + order * 0.34, drop, 0.42, 0.14),
      slotZ,
    );
  });

  return (
    <ModuleMotionContext.Provider value={motion}>
      <group ref={group} position={[slotX, slotY + drop, slotZ]}>
        <group position={layout.contentOffset}>{children}</group>
      </group>
    </ModuleMotionContext.Provider>
  );
}
