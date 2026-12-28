import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { ExtrudeGeometry, MathUtils, Matrix4, Shape, Vector2 } from 'three';
import type { Group, InstancedMesh, MeshBasicMaterial, Texture } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { HERO_DESK_MODEL_PATH } from '../models/registry';
import { LegoModelSlot } from '../primitives/LegoModelSlot';
import { ProceduralBrick, studGeometry } from '../primitives/ProceduralBrick';
import { ProceduralMinifig } from '../primitives/ProceduralMinifig';
import { useStopMotionFrame } from '../animation/stopMotion';
import { ABS_FINISH, BRICK_HEIGHT, PLATE_HEIGHT, SEAM_GAP, STUD_HEIGHT } from '../primitives/legoMetrics';
import { createTerminalTexture, createViewportTexture } from '../primitives/screenTextures';
import { snapOffset, useAssemblyTime } from './assemblyMotion';

const WOOD = '#dcb082';
const WOOD_LIGHT = '#edcda1';
const DRAWER = '#c69a6f';
const CHARCOAL = '#242b36';
const GRAPHITE = '#414957';
const DESK_Y = BRICK_HEIGHT + PLATE_HEIGHT * 2;
const SURFACE_Y = DESK_Y + PLATE_HEIGHT;
const SEAT_Y = 1.31;
const CHAIR_X = -1.92;
const CHAIR_Z = 1.42;
const CHAIR_ANGLE = 2.68;

const WOOD_GROOVE = '#a8835a';

// LEGO "cheese slope" mouse: low at the front (-z), high at the palm (+z).
const MOUSE_GEOMETRY = (() => {
  const profile = new Shape();
  profile.moveTo(-0.24, 0);
  profile.lineTo(0.24, 0);
  profile.lineTo(0.24, 0.04);
  profile.quadraticCurveTo(-0.02, 0.16, -0.24, 0.12);
  profile.lineTo(-0.24, 0);
  const geometry = new ExtrudeGeometry(profile, {
    depth: 0.3, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 12,
  });
  geometry.translate(0, 0.014, -0.15);
  geometry.rotateY(Math.PI / 2);
  return geometry;
})();

const FLOATERS: { center: Vec3Tuple; color: string; width: number; depth: number; height: number }[] = [
  { center: [-4.62, 3.43, -0.65], color: '#f5c518', width: 2, depth: 1, height: PLATE_HEIGHT },
  { center: [-2.4, 4.43, -3.34], color: '#1e64c8', width: 1, depth: 1, height: BRICK_HEIGHT },
  { center: [0.15, 4.74, -3.35], color: '#d92b2b', width: 2, depth: 1, height: PLATE_HEIGHT },
  { center: [2.72, 4.77, -3.42], color: '#1f9d55', width: 2, depth: 1, height: BRICK_HEIGHT },
  { center: [4.5, 2.33, -0.52], color: '#f5c518', width: 1, depth: 1, height: PLATE_HEIGHT },
  { center: [4.05, 1.24, 2.18], color: '#1e64c8', width: 2, depth: 1, height: PLATE_HEIGHT },
  { center: [2.03, 0.93, 2.24], color: '#d92b2b', width: 1, depth: 1, height: PLATE_HEIGHT },
  { center: [-4.48, 1.24, 1.88], color: '#1f9d55', width: 1, depth: 2, height: PLATE_HEIGHT },
  { center: [-4.13, 1.4, -0.07], color: '#d92b2b', width: 1, depth: 1, height: PLATE_HEIGHT },
];

function AssemblyPart({
  at, spread, delay, drop, clock, children,
}: {
  at: Vec3Tuple;
  spread: Vec3Tuple;
  delay: number;
  drop: number;
  clock: ReturnType<typeof useAssemblyTime>;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  const separation = useRef(0);
  useStopMotionFrame((_, delta, reduced) => {
    if (!group.current) return;
    const target = usePortfolioStore.getState().isExploded ? 1 : 0;
    const next = reduced ? target : MathUtils.damp(separation.current, target, 9, delta);
    separation.current = Math.abs(next - target) < 0.002 ? target : next;
    const distance = separation.current;
    group.current.position.set(
      at[0] + spread[0] * distance,
      at[1] + spread[1] * distance + snapOffset(clock.current, delay, drop, 0.37, 0.15),
      at[2] + spread[2] * distance,
    );
  });

  return <group ref={group} position={at}>{children}</group>;
}

/** Drawer front: a plate under a tile with a visible seam, plus a 1x2 plate with a bar handle. */
function DrawerFace({ height }: { height: number }) {
  const total = height - 0.105;
  const gap = 0.02;
  const part = (total - gap) / 2;
  const bottom = height / 2 - total / 2;
  const handleY = height / 2;
  return (
    <>
      <RoundedBox args={[2.23, part, 0.1]} position={[0, bottom + part / 2, 1.61]} radius={0.028} castShadow receiveShadow>
        <meshPhysicalMaterial color={WOOD_LIGHT} {...ABS_FINISH} />
      </RoundedBox>
      <RoundedBox args={[2.23, part, 0.1]} position={[0, bottom + part * 1.5 + gap, 1.61]} radius={0.028} castShadow receiveShadow>
        <meshPhysicalMaterial color={WOOD_LIGHT} {...ABS_FINISH} />
      </RoundedBox>
      <mesh position={[0, bottom + part + gap / 2, 1.604]}>
        <boxGeometry args={[2.2, gap, 0.09]} />
        <meshStandardMaterial color={WOOD_GROOVE} roughness={0.7} />
      </mesh>
      <RoundedBox args={[0.62, 0.07, 0.1]} position={[0, handleY, 1.71]} radius={0.024} castShadow>
        <meshPhysicalMaterial color="#655144" {...ABS_FINISH} />
      </RoundedBox>
      {[-0.2, 0.2].map((x) => (
        <RoundedBox key={x} args={[0.05, 0.05, 0.08]} position={[x, handleY, 1.79]} radius={0.015} castShadow>
          <meshPhysicalMaterial color="#655144" {...ABS_FINISH} />
        </RoundedBox>
      ))}
      <mesh position={[0, handleY, 1.84]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 0.5, 14]} />
        <meshPhysicalMaterial color="#8b7360" {...ABS_FINISH} />
      </mesh>
    </>
  );
}

function DeskSupports() {
  return (
    <>
      <ProceduralBrick position={[-2.4, 0, -0.43]} width={1} depth={4} height={PLATE_HEIGHT} color={DRAWER} />
      {[-1.63, 0.77].map((z) => (
        <group key={z} position={[-2.4, 0, z]}>
          <ProceduralBrick width={1} depth={1} position-y={PLATE_HEIGHT} color={WOOD} />
          <ProceduralBrick width={1} depth={1} position-y={PLATE_HEIGHT + BRICK_HEIGHT} height={PLATE_HEIGHT} color={WOOD} />
        </group>
      ))}
      {[0, 1, 2].map((index) => {
        const height = DESK_Y / 3;
        return (
          <group key={index} position={[2, index * height, -0.43]}>
            <ProceduralBrick width={3} depth={4} height={height} color={WOOD} />
            <DrawerFace height={height} />
          </group>
        );
      })}
    </>
  );
}

function SwivelChair() {
  const swivel = useRef<Group>(null);
  useStopMotionFrame((time, _, reduced) => {
    if (swivel.current) swivel.current.rotation.y = reduced ? 0 : Math.sin(time * 1.25) * 0.025;
  });

  return (
    <group rotation-y={CHAIR_ANGLE}>
      {Array.from({ length: 5 }, (_, index) => (
        <group key={index} rotation-y={index * Math.PI * 2 / 5}>
          <RoundedBox args={[0.17, 0.11, 0.65]} position={[0, 0.23, 0.31]} radius={0.04} castShadow>
            <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
          </RoundedBox>
          {[0.25, 0.5].map((z) => (
            <mesh key={z} geometry={studGeometry} position={[0, 0.285, z]} scale={0.42} castShadow>
              <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
            </mesh>
          ))}
          {[-0.105, 0.105].map((x) => (
            <RoundedBox key={x} args={[0.035, 0.16, 0.1]} position={[x, 0.21, 0.62]} radius={0.012} castShadow>
              <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
            </RoundedBox>
          ))}
          <mesh position={[0, 0.13, 0.62]} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.17, 16]} />
            <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
          </mesh>
        </group>
      ))}
      <mesh position-y={0.7} castShadow>
        <cylinderGeometry args={[0.15, 0.19, 0.94, 20]} />
        <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
      </mesh>
      <mesh position-y={1.055} castShadow>
        <cylinderGeometry args={[0.35, 0.35, 0.07, 28]} />
        <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
      </mesh>
      <group ref={swivel}>
        {/* Top half of the 2x2 round turntable */}
        <mesh position-y={1.1} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.05, 24]} />
          <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
        </mesh>
        {/* Seat: tile over plate with a visible seam */}
        <RoundedBox args={[1.1, 0.1, 1.02]} position-y={SEAT_Y - 0.05} radius={0.04} castShadow receiveShadow>
          <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
        </RoundedBox>
        <RoundedBox args={[1.07, 0.09, 0.99]} position-y={SEAT_Y - 0.155} radius={0.035} castShadow receiveShadow>
          <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
        </RoundedBox>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.585, SEAT_Y - 0.15, 0.05]}>
            <RoundedBox args={[0.07, 0.12, 0.26]} radius={0.02} castShadow>
              <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
            </RoundedBox>
            <mesh position-x={side * 0.045} rotation-z={Math.PI / 2}>
              <torusGeometry args={[0.045, 0.016, 8, 16]} />
              <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
            </mesh>
          </group>
        ))}
        <RoundedBox args={[0.21, 0.67, 0.17]} position={[0, 1.49, -0.47]} radius={0.045} castShadow>
          <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
        </RoundedBox>
        {/* Hinge clip joining the support post to the backrest */}
        <mesh position={[0, 1.6, -0.545]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.36, 14]} />
          <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
        </mesh>
        <group position={[0, 1.88, -0.49]} rotation-x={-0.13}>
          <RoundedBox args={[1.05, 0.83, 0.21]} radius={0.09} castShadow receiveShadow>
            <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
          </RoundedBox>
          {[-0.34, 0, 0.34].map((x) => (
            <mesh key={x} geometry={studGeometry} position={[x, 0.405, 0]} scale={0.36} castShadow>
              <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function Monitor({ image, yaw }: { image: Texture; yaw: number }) {
  const display = useRef<MeshBasicMaterial>(null!);
  useFrame((_, delta) => {
    const brightness = usePortfolioStore.getState().theme === 'dark' ? 1.24 : 1;
    display.current.color.setScalar(MathUtils.damp(display.current.color.r, brightness, 10, delta));
  });
  return (
    <group rotation-y={yaw}>
      <ProceduralBrick width={1} depth={1} height={0.13} color={CHARCOAL} flatTop />
      <RoundedBox args={[0.18, 0.67, 0.17]} position={[0, 0.45, -0.06]} rotation-x={-0.15} radius={0.044} castShadow>
        <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
      </RoundedBox>
      <mesh position={[0, 0.71, 0]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.4, 20]} />
        <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
      </mesh>
      <group position={[0, 0.89, 0.13]} rotation-x={-0.085}>
        <RoundedBox args={[2.24, 1.34, 0.19]} radius={0.055} castShadow receiveShadow>
          <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
        </RoundedBox>
        <RoundedBox args={[0.38, 0.28, 0.06]} position={[0, -0.1, -0.12]} radius={0.02} castShadow>
          <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
        </RoundedBox>
        {[-0.55, 0.55].map((x) => (
          <mesh key={x} geometry={studGeometry} position={[x, 0.38, -0.095]} rotation-x={-Math.PI / 2} scale={0.4}>
            <meshPhysicalMaterial color={GRAPHITE} {...ABS_FINISH} />
          </mesh>
        ))}
        <mesh position={[0, 0.018, 0.098]}>
          <planeGeometry args={[2.1, 2.1 * 9 / 16]} />
          <meshBasicMaterial ref={display} map={image} toneMapped={false} />
        </mesh>
        <mesh position={[0.98, -0.622, 0.099]}>
          <circleGeometry args={[0.018, 14]} />
          <meshBasicMaterial color="#82f8bc" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Keyboard() {
  const keys = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = keys.current;
    if (!mesh) return;
    const transform = new Matrix4();
    for (let row = 0; row < 3; row++) {
      for (let key = 0; key < 11; key++) {
        transform.makeTranslation((key - 5) * 0.131, 0.108, (row - 1) * 0.137 - 0.063);
        mesh.setMatrixAt(row * 11 + key, transform);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  return (
    <>
      <ProceduralBrick width={2} depth={1} height={0.11} color={CHARCOAL} flatTop />
      <instancedMesh ref={keys} args={[undefined, undefined, 33]} castShadow>
        <boxGeometry args={[0.103, 0.027, 0.104]} />
        <meshPhysicalMaterial color="#a8b1be" {...ABS_FINISH} />
      </instancedMesh>
      <RoundedBox args={[0.62, 0.032, 0.102]} position={[0, 0.11, 0.2]} radius={0.014} castShadow>
        <meshPhysicalMaterial color="#a8b1be" {...ABS_FINISH} />
      </RoundedBox>
    </>
  );
}

const MUG_PROFILE = [
  [0, 0.005], [0.171, 0.005], [0.193, 0.024], [0.204, 0.075],
  [0.213, 0.361], [0.209, 0.377], [0.182, 0.38], [0.171, 0.368],
  [0.167, 0.09], [0.149, 0.064], [0, 0.064],
].map(([radius, y]) => new Vector2(radius, y));

function Mug() {
  return (
    <>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[MUG_PROFILE, 32]} />
        <meshPhysicalMaterial color="#f5c518" {...ABS_FINISH} />
      </mesh>
      <mesh position={[0.215, 0.207, 0]} scale={[1, 1.1, 1]} castShadow>
        <torusGeometry args={[0.102, 0.036, 12, 24]} />
        <meshPhysicalMaterial color="#f5c518" {...ABS_FINISH} />
      </mesh>
      <mesh position-y={0.309} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.172, 32]} />
        <meshPhysicalMaterial color="#593724" {...ABS_FINISH} />
      </mesh>
    </>
  );
}

function FloatingBrick({ piece, index }: { piece: (typeof FLOATERS)[number]; index: number }) {
  const group = useRef<Group>(null);
  // The pivot is at the center of the body and studs, so the same swept sphere
  // covers every rotation. Placements also allow 0.11 on X/Z and 0.213 on Y.
  const halfHeight = (piece.height - SEAM_GAP + STUD_HEIGHT) / 2;
  useStopMotionFrame((sample, _, reduced) => {
    if (!group.current) return;
    const time = sample * (0.75 + index * 0.04);
    const phase = index * 2.13;
    const sway = reduced ? 0 : 1;
    group.current.position.set(
      piece.center[0] + sway * 0.11 * Math.cos(time * 0.7 + phase),
      piece.center[1] + sway * (0.17 * Math.sin(time + phase) + 0.043 * Math.sin(2.2 * time + phase)),
      piece.center[2] + sway * 0.11 * Math.sin(time * 0.62 + phase),
    );
    group.current.rotation.set(
      0.22 + sway * 0.15 * Math.sin(time + phase),
      index * 0.67 + sway * time * 0.43,
      sway * 0.24 * Math.cos(time + phase),
    );
  });

  return (
    <group ref={group} position={piece.center}>
      <ProceduralBrick position-y={-halfHeight} width={piece.width} depth={piece.depth} height={piece.height} color={piece.color} />
    </group>
  );
}

export function HeroScene() {
  const assembly = useAssemblyTime(1);
  const isExploded = usePortfolioStore((state) => state.isExploded);
  const terminal = useMemo(createTerminalTexture, []);
  const viewport = useMemo(createViewportTexture, []);
  useEffect(() => () => {
    terminal.dispose();
    viewport.dispose();
  }, [terminal, viewport]);

  return (
    <>
      <LegoModelSlot
        modelPath={HERO_DESK_MODEL_PATH}
        isExploded={isExploded}
        fallback={(
          <>
            <AssemblyPart clock={assembly} at={[0, 0, 0]} spread={[0, 0, 0]} delay={0} drop={0.9}>
              <DeskSupports />
            </AssemblyPart>
            <AssemblyPart clock={assembly} at={[0, DESK_Y, -0.43]} spread={[0, 0.6, -0.55]} delay={0.18} drop={1.16}>
              {[-1.6, 1.6].map((x) => (
                <group key={x} position-x={x}>
                  <ProceduralBrick width={4} depth={4} height={PLATE_HEIGHT} color={WOOD_LIGHT} flatTop />
                  {/* 2x4 tile division groove */}
                  <mesh position={[0, PLATE_HEIGHT - SEAM_GAP + 0.001, 0]}>
                    <boxGeometry args={[3.14, 0.002, 0.014]} />
                    <meshStandardMaterial color={WOOD_GROOVE} roughness={0.7} />
                  </mesh>
                </group>
              ))}
              {/* Exposed stud row along the back edge */}
              {Array.from({ length: 7 }, (_, index) => (
                <mesh
                  key={index}
                  geometry={studGeometry}
                  position={[-2.8 + index * 0.8, PLATE_HEIGHT - SEAM_GAP, -1.2]}
                  castShadow
                  receiveShadow
                >
                  <meshPhysicalMaterial color={WOOD_LIGHT} {...ABS_FINISH} />
                </mesh>
              ))}
            </AssemblyPart>
            <AssemblyPart clock={assembly} at={[CHAIR_X, 0, CHAIR_Z]} spread={[-0.65, 0, 0.92]} delay={0.12} drop={0.82}>
              <SwivelChair />
            </AssemblyPart>
          </>
        )}
      />
      <AssemblyPart clock={assembly} at={[2.81, SURFACE_Y, -0.48]} spread={[0, 0.6, -0.55]} delay={0.18} drop={1.16}>
        <LegoLightFixture variant="desk" rotation-y={Math.PI} power={13} />
      </AssemblyPart>
      <AssemblyPart clock={assembly} at={[-1.29, SURFACE_Y, -1.07]} spread={[-1.15, 0.88, -0.62]} delay={0.32} drop={1.33}>
        <Monitor image={terminal} yaw={0.2} />
      </AssemblyPart>
      <AssemblyPart clock={assembly} at={[1.18, SURFACE_Y, -1.05]} spread={[1.22, 0.93, -0.75]} delay={0.41} drop={1.48}>
        <Monitor image={viewport} yaw={-0.19} />
      </AssemblyPart>
      <AssemblyPart clock={assembly} at={[-1.35, SURFACE_Y, 0.35]} spread={[-0.27, 0.75, 0.84]} delay={0.46} drop={1.01}>
        <group rotation-y={-0.46} scale={1}><Keyboard /></group>
      </AssemblyPart>
      <AssemblyPart clock={assembly} at={[0.07, SURFACE_Y, 0.57]} spread={[0.6, 0.54, 0.74]} delay={0.52} drop={0.95}>
        <mesh geometry={MOUSE_GEOMETRY} castShadow receiveShadow>
          <meshPhysicalMaterial color={CHARCOAL} {...ABS_FINISH} />
        </mesh>
        <mesh position={[0, 0.093, -0.12]} rotation-x={-0.318}>
          <boxGeometry args={[0.3, 0.006, 0.01]} />
          <meshStandardMaterial color="#0f131a" roughness={0.6} />
        </mesh>
      </AssemblyPart>
      <AssemblyPart clock={assembly} at={[2.57, SURFACE_Y, 0.5]} spread={[0.91, 0.42, 0.52]} delay={0.57} drop={0.87}>
        <Mug />
      </AssemblyPart>
      <AssemblyPart clock={assembly} at={[CHAIR_X, SEAT_Y, CHAIR_Z]} spread={[-1.12, 0.58, 1.39]} delay={0.62} drop={1.1}>
        <group rotation-y={CHAIR_ANGLE}>
          <ProceduralMinifig pose="sitting" position={[0, -0.45, -0.06]} />
        </group>
      </AssemblyPart>
      {FLOATERS.map((piece, index) => <FloatingBrick key={index} piece={piece} index={index} />)}
    </>
  );
}
