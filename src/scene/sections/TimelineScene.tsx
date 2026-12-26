import type { ThreeElements } from '@react-three/fiber';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { BRICK_HEIGHT, PLATE_HEIGHT } from '../primitives/legoMetrics';

export function TimelineScene(props: ThreeElements['group']) {
  return (
    <group {...props}>
      <ProceduralBrick width={4} depth={4} height={PLATE_HEIGHT} color="#d1d5db" />
      <ProceduralBrick position-y={PLATE_HEIGHT} color="#d1d5db" />
      <ProceduralBrick position-y={PLATE_HEIGHT + BRICK_HEIGHT} color="#f5c518" />
    </group>
  );
}
