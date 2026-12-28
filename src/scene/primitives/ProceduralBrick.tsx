import { RoundedBox } from '@react-three/drei';
import type { ThreeElements } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { LatheGeometry, Matrix4, MeshPhysicalMaterial, Vector2 } from 'three';
import type { ColorRepresentation, InstancedMesh } from 'three';
import {
  ABS_FINISH, BRICK_HEIGHT, CLEAN_ABS_FINISH, SEAM_GAP, STUD_HEIGHT, STUD_PITCH, STUD_RADIUS,
} from './legoMetrics';

// Chamfered molded stud: beveled outer edge, a raised rim that catches speculars
// and a shallow recessed center.
export const studGeometry = new LatheGeometry([
  new Vector2(0, 0),
  new Vector2(STUD_RADIUS, 0),
  new Vector2(STUD_RADIUS, STUD_HEIGHT - 0.032),
  new Vector2(STUD_RADIUS - 0.005, STUD_HEIGHT - 0.018),
  new Vector2(STUD_RADIUS - 0.014, STUD_HEIGHT - 0.006),
  new Vector2(STUD_RADIUS - 0.028, STUD_HEIGHT),
  new Vector2(STUD_RADIUS - 0.054, STUD_HEIGHT),
  new Vector2(STUD_RADIUS - 0.064, STUD_HEIGHT - 0.009),
  new Vector2(0, STUD_HEIGHT - 0.009),
], 28);

type ProceduralBrickProps = ThreeElements['group'] & {
  width?: number;
  depth?: number;
  height?: number;
  color: ColorRepresentation;
  flatTop?: boolean;
  ghost?: boolean;
  imperfections?: boolean;
  emissive?: ColorRepresentation;
  opacity?: number;
};

/** The origin is on the bottom of the piece, at the center of its stud grid. */
export function ProceduralBrick({
  width = 2, depth = 2, height = BRICK_HEIGHT, color, flatTop = false,
  ghost = false, imperfections = true, emissive = '#000', opacity = 1, ...groupProps
}: ProceduralBrickProps) {
  const studs = useRef<InstancedMesh>(null);
  const material = useMemo(() => new MeshPhysicalMaterial(), []);
  const surfaceOpacity = opacity * (ghost ? 0.28 : 1);
  const opaque = surfaceOpacity >= 1;
  const bodyHeight = height - SEAM_GAP;

  useLayoutEffect(() => {
    material.color.set(color);
    material.emissive.set(emissive);
    const hasEmission = material.emissive.r > 0 || material.emissive.g > 0 || material.emissive.b > 0;
    const finish = imperfections && !hasEmission ? ABS_FINISH : CLEAN_ABS_FINISH;
    if (
      material.roughnessMap !== finish.roughnessMap ||
      material.clearcoatRoughnessMap !== finish.clearcoatRoughnessMap ||
      material.bumpMap !== finish.bumpMap
    ) {
      material.needsUpdate = true;
    }
    material.setValues(finish);
    material.opacity = surfaceOpacity;
    material.depthWrite = opaque;
    if (material.transparent === opaque) {
      material.transparent = !opaque;
      material.needsUpdate = true;
    }
  }, [color, emissive, imperfections, material, opaque, surfaceOpacity]);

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

  // Tiles get a recessed lip around the bottom perimeter, like a smooth tile on plates.
  const grooveHeight = flatTop ? Math.min(0.045, bodyHeight * 0.24) : 0;
  const bodyWidth = width * STUD_PITCH - SEAM_GAP;
  const bodyDepth = depth * STUD_PITCH - SEAM_GAP;
  const upperHeight = bodyHeight - grooveHeight;

  return (
    <group {...groupProps}>
      <RoundedBox
        args={[bodyWidth, upperHeight, bodyDepth]}
        position-y={grooveHeight + upperHeight / 2}
        radius={Math.min(0.04, upperHeight * 0.45)}
        smoothness={2}
        bevelSegments={2}
        material={material}
        castShadow={opaque}
        receiveShadow
      />
      {flatTop && (
        <mesh position-y={grooveHeight / 2} material={material} receiveShadow>
          <boxGeometry args={[bodyWidth - 0.07, grooveHeight + 0.002, bodyDepth - 0.07]} />
        </mesh>
      )}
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
