import type { ThreeElements } from '@react-three/fiber';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { PLATE_HEIGHT } from '../primitives/legoMetrics';

export function ProjectHubScene(props: ThreeElements['group']) {
  return (
    <group {...props}>
      <ProceduralBrick width={6} depth={4} height={PLATE_HEIGHT} color="#d1d5db" />
      <ProceduralBrick position={[0, PLATE_HEIGHT, 0]} color="#94a3b8" ghost />
    </group>
  );
}
