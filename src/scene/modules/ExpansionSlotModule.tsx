import { useFrame } from '@react-three/fiber';
import { useStopMotionFrame } from '../animation/stopMotion';
import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, EdgesGeometry } from 'three';
import type { Group, LineBasicMaterial } from 'three';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { BRICK_HEIGHT, PLATE_HEIGHT, STUD_PITCH } from '../primitives/legoMetrics';
import { ExpansionCrane } from './ExpansionCrane';
import { useModuleMotion } from './ModuleShell';
import { getModuleLayout } from './moduleLayout';
import type { ModuleProps } from './moduleLayout';
import { LEGO_YELLOW, Part } from './moduleParts';

const GHOST_WIDTH = 2;
const GHOST_DEPTH = 2;
const GHOST_HEIGHT = BRICK_HEIGHT + PLATE_HEIGHT;

/** Translucent placeholder snapped onto the free baseplate studs. */
function GhostSlot({ color }: { color: string }) {
  const motion = useModuleMotion();
  const outline = useRef<LineBasicMaterial>(null);
  const marker = useRef<Group>(null);
  const edges = useMemo(() => {
    const box = new BoxGeometry(GHOST_WIDTH * STUD_PITCH, GHOST_HEIGHT, GHOST_DEPTH * STUD_PITCH);
    const geometry = new EdgesGeometry(box);
    box.dispose();
    return geometry;
  }, []);

  useEffect(() => () => edges.dispose(), [edges]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    if (outline.current) outline.current.opacity = (0.5 + 0.35 * Math.sin(time * 2.1)) * (1 - 0.5 * motion.dim);
  });
  useStopMotionFrame((sample, _, reduced) => {
    const time = reduced ? 0 : sample;
    if (marker.current) {
      marker.current.position.y = 0.26 + Math.sin(time * 1.5) * 0.04;
      marker.current.rotation.y = time * 0.9;
    }
  });

  return (
    <group>
      <ProceduralBrick width={GHOST_WIDTH} depth={GHOST_DEPTH} height={BRICK_HEIGHT} color={color} ghost />
      <ProceduralBrick position-y={BRICK_HEIGHT} width={GHOST_WIDTH} depth={GHOST_DEPTH} height={PLATE_HEIGHT} color={color} ghost />
      <lineSegments geometry={edges} position-y={GHOST_HEIGHT / 2}>
        <lineBasicMaterial ref={outline} color="#6b7280" transparent opacity={0.7} userData={{ noDim: true }} />
      </lineSegments>
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
        <Part
          key={`${x}${z}`}
          size={[0.07, 0.34, 0.07]}
          color={LEGO_YELLOW}
          position={[x * (GHOST_WIDTH * STUD_PITCH / 2 + 0.03), 0.17, z * (GHOST_DEPTH * STUD_PITCH / 2 + 0.03)]}
          radius={0.02}
        />
      )))}
      <group ref={marker} position-z={1.05}>
        <Part size={[0.42, 0.11, 0.11]} color={LEGO_YELLOW} radius={0.03} />
        <Part size={[0.11, 0.42, 0.11]} color={LEGO_YELLOW} radius={0.03} />
      </group>
    </group>
  );
}

export function ExpansionSlotModule({ project }: ModuleProps) {
  return (
    <group position-y={getModuleLayout(project.id).bottomY}>
      <GhostSlot color={project.color} />
      <ExpansionCrane position={[-0.55, 0, -1.25]} />
    </group>
  );
}
