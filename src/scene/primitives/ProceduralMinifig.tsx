import { RoundedBox } from '@react-three/drei';
import { useMotionFrame } from '../motion/motion';
import type { ThreeElements } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Group } from 'three';
import type { ReactNode } from 'react';
import { MINIFIG_MODEL_PATH } from '../models/registry';
import { LegoModelSlot } from './LegoModelSlot';
import { ABS_FINISH } from './legoMetrics';

const YELLOW = '#f9c532';
const BLUE = '#26669e';
const PANTS = '#263449';
const HAIR = '#352620';

type ProceduralMinifigProps = ThreeElements['group'] & {
  pose?: 'sitting' | 'standing' | 'waving';
  heldPiece?: ReactNode;
  /** Only the upper body animates; the feet stay pressed on their studs. */
  plantedFeet?: boolean;
};

function createFace() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#302018';
    for (const x of [89, 167]) {
      context.beginPath();
      context.ellipse(x, 53, 8, 11, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = context.fillStyle;
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(109, 78);
    context.quadraticCurveTo(128, 96, 147, 78);
    context.stroke();
    context.lineWidth = 4;
    for (const x of [89, 167]) {
      context.beginPath();
      context.moveTo(x - 12, 34);
      context.quadraticCurveTo(x, 27, x + 12, 33);
      context.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const ACTION_BY_POSE = { sitting: 'Typing', standing: 'Idle', waving: 'Wave' };

export function ProceduralMinifig({ pose = 'standing', heldPiece, plantedFeet, ...groupProps }: ProceduralMinifigProps) {
  if (!MINIFIG_MODEL_PATH) {
    return <ProceduralMinifigFallback pose={pose} heldPiece={heldPiece} {...groupProps} />;
  }

  return (
    <group {...groupProps}>
      <group scale={MINIFIG_MODEL_PATH ? 0.75 : 1}>
        <LegoModelSlot
          modelPath={MINIFIG_MODEL_PATH}
          animationName={ACTION_BY_POSE[pose]}
          plantedFeet={plantedFeet}
          fallback={<ProceduralMinifigFallback pose={pose} heldPiece={heldPiece} />}
        />
      </group>
    </group>
  );

}

function ProceduralMinifigFallback({
  pose = 'standing', heldPiece, ...groupProps
}: ProceduralMinifigProps) {
  const face = useMemo(createFace, []);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const sitting = pose === 'sitting';
  const waving = pose === 'waving';
  const leftAngle = sitting ? -0.96 : -0.18;
  const rightAngle = sitting ? -1.02 : waving ? -2.15 : heldPiece ? -1.05 : -0.18;

  useEffect(() => () => face.dispose(), [face]);
  useMotionFrame((time, _, reduced) => {
    if (!leftArm.current || !rightArm.current) return;
    // Typing comes in bursts and waving in short greetings; both rest in between.
    const burst = reduced ? 0 : Math.max(0, Math.min(1, Math.sin(time * 0.9) * 3));
    leftArm.current.rotation.x = leftAngle + (sitting ? Math.sin(time * 14) * 0.05 * burst : 0);
    rightArm.current.rotation.x = rightAngle + (sitting ? Math.sin(time * 15 + 1.3) * 0.05 * burst : 0);
    rightArm.current.rotation.z = waving ? 0.55 + Math.sin(time * 9) * 0.22 * burst : 0.16;
  });

  return (
    <group {...groupProps}>
      <group position-y={sitting ? 0.18 : 0.85}>
        <RoundedBox args={[0.72, 0.22, 0.43]} radius={0.045} castShadow>
          <meshPhysicalMaterial color={PANTS} {...ABS_FINISH} />
        </RoundedBox>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.18, -0.07, 0]} rotation-x={sitting ? -1.48 : 0}>
            <RoundedBox args={[0.33, 0.47, 0.36]} radius={0.045} position-y={-0.223} castShadow>
              <meshPhysicalMaterial color={PANTS} {...ABS_FINISH} />
            </RoundedBox>
            <group position-y={-0.448} rotation-x={sitting ? 1.48 : 0}>
              <RoundedBox args={[0.34, 0.33, 0.49]} radius={0.04} position={[0, -0.167, 0.064]} castShadow>
                <meshPhysicalMaterial color={PANTS} {...ABS_FINISH} />
              </RoundedBox>
            </group>
          </group>
        ))}

        <group position-y={0.443} scale={[1, 1, 0.61]}>
          <mesh rotation-y={Math.PI / 4} castShadow>
            <cylinderGeometry args={[0.49, 0.6, 0.64, 4]} />
            <meshPhysicalMaterial color={BLUE} {...ABS_FINISH} />
          </mesh>
        </group>
        <mesh position-y={0.811} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.15, 20]} />
          <meshPhysicalMaterial color={YELLOW} {...ABS_FINISH} />
        </mesh>

        {[-1, 1].map((side) => (
          <group
            key={side}
            ref={side < 0 ? leftArm : rightArm}
            position={[side * 0.38, 0.65, 0]}
            rotation={[side < 0 ? leftAngle : rightAngle, 0, side * 0.16]}
          >
            <RoundedBox args={[0.23, 0.35, 0.25]} position-y={-0.105} radius={0.075} castShadow>
              <meshPhysicalMaterial color={BLUE} {...ABS_FINISH} />
            </RoundedBox>
            <group position-y={-0.24} rotation-x={-0.36}>
              <RoundedBox args={[0.21, 0.27, 0.23]} position-y={-0.092} radius={0.062} castShadow>
                <meshPhysicalMaterial color={BLUE} {...ABS_FINISH} />
              </RoundedBox>
              <mesh position={[0, -0.278, 0.025]} rotation={[0, Math.PI / 2, Math.PI / 4]} castShadow>
                <torusGeometry args={[0.082, 0.041, 10, 18, Math.PI * 1.48]} />
                <meshPhysicalMaterial color={YELLOW} {...ABS_FINISH} />
              </mesh>
              {side > 0 && heldPiece && (
                <group position={[0.04, -0.34, 0.06]} rotation-x={1.41}>
                  {heldPiece}
                </group>
              )}
            </group>
          </group>
        ))}

        <group position-y={1.105} rotation-y={sitting ? -0.38 : 0}>
          <mesh castShadow>
            <cylinderGeometry args={[0.303, 0.295, 0.492, 32]} />
            <meshPhysicalMaterial color={YELLOW} {...ABS_FINISH} />
          </mesh>
          <mesh position-y={-0.023} renderOrder={1}>
            <cylinderGeometry args={[0.305, 0.302, 0.28, 16, 1, true, -0.93, 1.86]} />
            <meshBasicMaterial map={face} transparent depthWrite={false} />
          </mesh>
          <mesh position-y={0.213} scale={[1, 0.55, 1]} castShadow>
            <sphereGeometry args={[0.329, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color={HAIR} {...ABS_FINISH} />
          </mesh>
          <mesh position-y={0.116} castShadow>
            <cylinderGeometry args={[0.329, 0.308, 0.198, 24, 1, false, 0.98, Math.PI * 2 - 1.96]} />
            <meshPhysicalMaterial color={HAIR} {...ABS_FINISH} />
          </mesh>
          <RoundedBox args={[0.45, 0.12, 0.126]} position={[-0.06, 0.199, 0.249]} rotation-z={0.19} radius={0.05} castShadow>
            <meshPhysicalMaterial color={HAIR} {...ABS_FINISH} />
          </RoundedBox>
        </group>
      </group>
    </group>
  );
}
