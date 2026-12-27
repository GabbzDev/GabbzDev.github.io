import { useFrame } from '@react-three/fiber';
import { useStopMotionFrame } from '../animation/stopMotion';
import { useLayoutEffect, useRef } from 'react';
import { AdditiveBlending, Matrix4, Vector3 } from 'three';
import type { Group, InstancedMesh, Mesh, MeshStandardMaterial } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { ABS_FINISH, PLATE_HEIGHT } from '../primitives/legoMetrics';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';
import {
  CHARCOAL, Cylinder, LEGO_GREEN, Part, STEEL,
} from './moduleParts';

const BASE_BOTTOM = -0.6;
const BASE_HEIGHT = 0.96;
const BASE_TOP = BASE_BOTTOM + BASE_HEIGHT;
const LAYER_TRAVEL = 0.62;
const GRID_X = 8;
const GRID_Z = 12;
const CELL = 0.2;

const CRYSTALS = [
  { color: '#38e8ff', phase: 0, radius: 0.46, height: 0.8 },
  { color: '#b46bff', phase: 1.57, radius: 0.46, height: 0.98 },
  { color: '#9dff4a', phase: 3.14, radius: 0.46, height: 0.86 },
  { color: '#ff6ad5', phase: 4.71, radius: 0.46, height: 1.04 },
];

function pseudoRandom(x: number, z: number) {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function ServerFan({ position }: { position: Vec3Tuple }) {
  const blades = useRef<Group>(null);
  useStopMotionFrame((_, delta, reduced) => {
    if (blades.current && !reduced) blades.current.rotation.z -= delta * 5.5;
  });

  return (
    <group position={position}>
      <Cylinder radius={0.3} height={0.05} color={CHARCOAL} rotation-x={Math.PI / 2} segments={28} />
      <mesh position-z={0.03}>
        <torusGeometry args={[0.26, 0.02, 8, 32]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.8} roughness={0.3} />
      </mesh>
      <group ref={blades} position-z={0.03}>
        {Array.from({ length: 6 }, (_, index) => (
          <Part
            key={index}
            size={[0.2, 0.065, 0.015]}
            color="#6c7a8f"
            radius={0.01}
            rotation-z={(index * Math.PI) / 3}
            position={[Math.cos((index * Math.PI) / 3) * 0.1, Math.sin((index * Math.PI) / 3) * 0.1, 0]}
          />
        ))}
        <Cylinder radius={0.06} height={0.05} color={STEEL} metal rotation-x={Math.PI / 2} />
      </group>
      {[0.2, -0.2].flatMap((x) => [0.2, -0.2].map((y) => (
        <Cylinder key={`${x}${y}`} radius={0.018} height={0.04} color={STEEL} metal rotation-x={Math.PI / 2} position={[x * 1.05, y * 1.05, 0.04]} segments={10} />
      )))}
    </group>
  );
}

function StatusStrips({ position }: { position: Vec3Tuple }) {
  const motion = useModuleMotion();
  const materials = [
    useRef<MeshStandardMaterial>(null),
    useRef<MeshStandardMaterial>(null),
    useRef<MeshStandardMaterial>(null),
    useRef<MeshStandardMaterial>(null),
  ];

  useFrame(({ clock }) => {
    for (let index = 0; index < materials.length; index++) {
      const material = materials[index];
      if (!material.current) continue;
      const pulse = 0.55 + 0.45 * Math.sin(clock.elapsedTime * (1.6 + index * 0.7) + index * 2.1);
      material.current.emissiveIntensity = (0.4 + pulse * 1.9) * (1 - 0.65 * motion.dim);
    }
  });

  return (
    <group position={position}>
      <Part size={[0.58, 0.62, 0.05]} color={CHARCOAL} radius={0.025} />
      {materials.map((ref, index) => (
        <mesh key={index} position={[0, 0.21 - index * 0.14, 0.03]}>
          <boxGeometry args={[0.46, 0.05, 0.02]} />
          <meshStandardMaterial
            ref={ref}
            color="#0d1a12"
            emissive={index === 2 ? '#ffd426' : '#3dff88'}
            emissiveIntensity={1}
          />
        </mesh>
      ))}
    </group>
  );
}

function TechBase() {
  return (
    <group>
      <ProceduralBrick position-y={BASE_BOTTOM} width={2} depth={3} height={BASE_HEIGHT} color="#262d3a" />
      <ServerFan position={[-0.33, -0.12, 1.2]} />
      <StatusStrips position={[0.37, -0.1, 1.2]} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.8, -0.12, 0]}>
          {Array.from({ length: 7 }, (_, index) => (
            <Part
              key={index}
              size={[0.025, 0.58, 0.06]}
              color="#10151d"
              position-z={(index - 3) * 0.23}
              radius={0.008}
            />
          ))}
        </group>
      ))}
      <Part size={[1.5, 0.045, 0.045]} color={LEGO_GREEN} position={[0, BASE_TOP - 0.1, 1.2]} radius={0.012} />
    </group>
  );
}

function VoxelArena({ color }: { color: string }) {
  const light = useRef<InstancedMesh>(null);
  const dark = useRef<InstancedMesh>(null);
  const walls = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const counts = { light: 0, dark: 0, walls: 0 };

    for (let i = 0; i < GRID_X; i++) {
      for (let j = 0; j < GRID_Z; j++) {
        const x = (i - (GRID_X - 1) / 2) * CELL;
        const z = (j - (GRID_Z - 1) / 2) * CELL;
        const height = 0.06 + Math.floor(pseudoRandom(i, j) * 3) * 0.03;
        position.set(x, PLATE_HEIGHT + height / 2, z);
        scale.set(CELL * 0.96, height, CELL * 0.96);
        matrix.makeScale(scale.x, scale.y, scale.z).setPosition(position);
        const target = (i + j) % 2 === 0 ? light.current : dark.current;
        const key = (i + j) % 2 === 0 ? 'light' : 'dark';
        target?.setMatrixAt(counts[key]++, matrix);

        const edge = i === 0 || j === 0 || i === GRID_X - 1 || j === GRID_Z - 1;
        if (edge) {
          position.set(x, PLATE_HEIGHT + height + 0.07, z);
          scale.set(CELL * 0.96, 0.14, CELL * 0.96);
          matrix.makeScale(scale.x, scale.y, scale.z).setPosition(position);
          walls.current?.setMatrixAt(counts.walls++, matrix);
        }
      }
    }
    for (const mesh of [light.current, dark.current, walls.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, []);

  const edgeCount = 2 * (GRID_X + GRID_Z) - 4;
  const half = (GRID_X * GRID_Z) / 2;

  return (
    <group>
      <ProceduralBrick width={2} depth={3} height={PLATE_HEIGHT} color={color} flatTop />
      <instancedMesh ref={light} args={[undefined, undefined, half]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial color="#35c47a" {...ABS_FINISH} />
      </instancedMesh>
      <instancedMesh ref={dark} args={[undefined, undefined, half]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial color="#178048" {...ABS_FINISH} />
      </instancedMesh>
      <instancedMesh ref={walls} args={[undefined, undefined, edgeCount]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial color="#8b94a3" {...ABS_FINISH} />
      </instancedMesh>
    </group>
  );
}

function ArenaGate() {
  const corners: [number, number][] = [[-0.62, -1.0], [0.62, -1.0], [-0.62, 1.0], [0.62, 1.0]];
  const baseY = PLATE_HEIGHT + 0.2;
  return (
    <group>
      {corners.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, baseY, z]}>
          {[0, 1, 2, 3].map((level) => (
            <Part
              key={level}
              size={[0.22, 0.22, 0.22]}
              color={level % 2 === 0 ? '#7b8494' : '#6b7280'}
              position-y={0.11 + level * 0.22}
              rotation-y={level * 0.06}
              radius={0.02}
            />
          ))}
          <Part size={[0.26, 0.1, 0.26]} color={LEGO_GREEN} position-y={0.93} radius={0.025} />
        </group>
      ))}
      {[-1, 1].map((side) => (
        <Part key={side} size={[1.5, 0.13, 0.17]} color="#8b94a3" position={[0, baseY + 1.04, side]} radius={0.03} />
      ))}
    </group>
  );
}

function VoxelFighter({ position, facing, shirt, phase }: {
  position: Vec3Tuple;
  facing: number;
  shirt: string;
  phase: number;
}) {
  const body = useRef<Group>(null);
  const swordArm = useRef<Group>(null);
  const offArm = useRef<Group>(null);

  useStopMotionFrame((sample, _, reduced) => {
    const time = (reduced ? 0 : sample) * 2.6 + phase;
    if (body.current) body.current.position.y = Math.abs(Math.sin(time)) * 0.018;
    if (swordArm.current) swordArm.current.rotation.x = -1.35 + Math.sin(time) * 0.85;
    if (offArm.current) offArm.current.rotation.x = Math.sin(time + Math.PI) * 0.5;
  });

  return (
    <group position={position} rotation-y={facing}>
      <group ref={body}>
        {[-1, 1].map((side) => (
          <Part key={side} size={[0.075, 0.14, 0.075]} color="#334155" position={[side * 0.045, 0.07, 0]} radius={0.008} />
        ))}
        <Part size={[0.17, 0.19, 0.09]} color={shirt} position-y={0.235} radius={0.012} />
        <Part size={[0.12, 0.12, 0.12]} color="#e6b98a" position-y={0.395} radius={0.012} />
        <Part size={[0.125, 0.04, 0.125]} color="#4a3626" position-y={0.46} radius={0.01} />
        <group ref={swordArm} position={[0.125, 0.31, 0]}>
          <Part size={[0.07, 0.16, 0.07]} color={shirt} position-y={-0.06} radius={0.01} />
          <group position={[0, -0.14, 0.02]}>
            <Part size={[0.03, 0.03, 0.26]} color="#e5e7eb" metal position-z={0.13} radius={0.006} />
            <Part size={[0.1, 0.025, 0.03]} color="#a16207" radius={0.006} />
          </group>
        </group>
        <group ref={offArm} position={[-0.125, 0.31, 0]}>
          <Part size={[0.07, 0.16, 0.07]} color={shirt} position-y={-0.06} radius={0.01} />
        </group>
      </group>
    </group>
  );
}

function EnergyCrystal({ crystal }: { crystal: (typeof CRYSTALS)[number] }) {
  const motion = useModuleMotion();
  const group = useRef<Group>(null);
  const core = useRef<MeshStandardMaterial>(null);
  const halo = useRef<Mesh>(null);

  useStopMotionFrame((sample, _, reduced) => {
    if (!group.current) return;
    const time = reduced ? 0 : sample;
    const angle = time * 0.55 + crystal.phase;
    group.current.position.set(
      Math.cos(angle) * crystal.radius * 0.82,
      crystal.height + Math.sin(time * 1.3 + crystal.phase * 2) * 0.05,
      Math.sin(angle) * crystal.radius,
    );
    group.current.rotation.y = time * 1.2 + crystal.phase;
  });
  useFrame(({ clock }) => {
    if (!core.current || !halo.current) return;
    const dim = 1 - 0.65 * motion.dim;
    const flicker = 0.85 + 0.15 * Math.sin(clock.elapsedTime * 4 + crystal.phase * 3);
    core.current.emissiveIntensity = 1.9 * flicker * dim;
    (halo.current.material as MeshStandardMaterial).opacity = 0.2 * flicker * dim;
  });

  return (
    <group ref={group}>
      <mesh scale={[0.75, 1.35, 0.75]} castShadow>
        <octahedronGeometry args={[0.09, 0]} />
        <meshStandardMaterial
          ref={core}
          color={crystal.color}
          emissive={crystal.color}
          emissiveIntensity={1.9}
          roughness={0.15}
          metalness={0.1}
          flatShading
        />
      </mesh>
      <mesh ref={halo} userData={{ noDim: true }}>
        <sphereGeometry args={[0.17, 14, 12]} />
        <meshBasicMaterial
          color={crystal.color}
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function LayerPins() {
  const group = useRef<Group>(null);
  const motion = useModuleMotion();
  const positions: [number, number][] = [[-0.4, -0.8], [0.4, -0.8], [-0.4, 0], [0.4, 0], [-0.4, 0.8], [0.4, 0.8]];

  useStopMotionFrame(() => {
    if (!group.current) return;
    const travel = motion.layer * LAYER_TRAVEL;
    group.current.visible = travel > 0.02;
    for (const pin of group.current.children) {
      pin.scale.y = Math.max(travel, 0.001);
      pin.position.y = travel / 2;
    }
  });

  return (
    <group ref={group} visible={false}>
      {positions.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0, z]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 1, 12]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.85} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export function SmpCombatModule({ project }: ModuleProps) {
  const motion = useModuleMotion();
  const arena = useRef<Group>(null);

  useStopMotionFrame(() => {
    if (arena.current) arena.current.position.y = BASE_TOP + motion.layer * LAYER_TRAVEL;
  });

  return (
    <group>
      <TechBase />
      <group position-y={BASE_TOP}>
        <LayerPins />
      </group>
      <group ref={arena} position-y={BASE_TOP}>
        <VoxelArena color={project.color} />
        <ArenaGate />
        <VoxelFighter position={[0, PLATE_HEIGHT + 0.1, -0.5]} facing={0} shirt="#2d9cdb" phase={0} />
        <VoxelFighter position={[0, PLATE_HEIGHT + 0.1, 0.5]} facing={Math.PI} shirt="#e24a4a" phase={Math.PI * 0.5} />
        <group position-y={PLATE_HEIGHT}>
          {CRYSTALS.map((crystal) => <EnergyCrystal key={crystal.color} crystal={crystal} />)}
        </group>
      </group>
    </group>
  );
}
