import { RoundedBox } from '@react-three/drei';
import type { ThreeElements } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { LatheGeometry, Matrix4, MeshPhysicalMaterial, Vector2 } from 'three';
import type { ColorRepresentation, InstancedMesh } from 'three';
import {
  ABS_FINISH, BRICK_HEIGHT, SEAM_GAP, STUD_HEIGHT, STUD_PITCH, STUD_RADIUS,
} from './legoMetrics';

export const studGeometry = new LatheGeometry([
  new Vector2(0, 0),
  new Vector2(STUD_RADIUS, 0),
  new Vector2(STUD_RADIUS, STUD_HEIGHT - 0.028),
  new Vector2(STUD_RADIUS - 0.006, STUD_HEIGHT - 0.012),
  new Vector2(STUD_RADIUS - 0.017, STUD_HEIGHT - 0.003),
  new Vector2(STUD_RADIUS - 0.027, STUD_HEIGHT),
  new Vector2(0, STUD_HEIGHT),
], 24);

type ProceduralBrickProps = ThreeElements['group'] & {
  width?: number;
  depth?: number;
  height?: number;
  color: ColorRepresentation;
  flatTop?: boolean;
  ghost?: boolean;
  emissive?: ColorRepresentation;
  opacity?: number;
};

/** The origin is on the bottom of the piece, at the center of its stud grid. */
export function ProceduralBrick({
  width = 2, depth = 2, height = BRICK_HEIGHT, color, flatTop = false,
  ghost = false, emissive = '#000', opacity = 1, ...groupProps
}: ProceduralBrickProps) {
  const studs = useRef<InstancedMesh>(null);
  const material = useMemo(() => new MeshPhysicalMaterial(ABS_FINISH), []);
  const surfaceOpacity = opacity * (ghost ? 0.28 : 1);
  const opaque = surfaceOpacity >= 1;
  const bodyHeight = height - SEAM_GAP;

  useLayoutEffect(() => {
    material.color.set(color);
    material.emissive.set(emissive);
    material.opacity = surfaceOpacity;
    material.depthWrite = opaque;
    if (material.transparent === opaque) {
      material.transparent = !opaque;
      material.needsUpdate = true;
    }
  }, [color, emissive, material, opaque, surfaceOpacity]);

  useEffect(() => () => material.dispose(), [material]);

  useLayoutEffect(() => {
    const mesh = studs.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    for (let z = 0; z < depth; z++) {
      for (let x = 0; x < width; x++) {
        matrix.makeTranslation(
          (x - (width - 1) / 2) * STUD_PITCH,
          bodyHeight - 0.008,
          (z - (depth - 1) / 2) * STUD_PITCH,
        );
        mesh.setMatrixAt(z * width + x, matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [bodyHeight, depth, flatTop, width]);

  return (
    <group {...groupProps}>
      <RoundedBox
        args={[width * STUD_PITCH - SEAM_GAP, bodyHeight, depth * STUD_PITCH - SEAM_GAP]}
        position-y={bodyHeight / 2}
        radius={0.035}
        smoothness={2}
        bevelSegments={2}
        material={material}
        castShadow={opaque}
        receiveShadow
      />
      {!flatTop && (
        <instancedMesh
          ref={studs}
          args={[studGeometry, material, width * depth]}
          castShadow={opaque}
          receiveShadow
        />
      )}
    </group>
  );
}
