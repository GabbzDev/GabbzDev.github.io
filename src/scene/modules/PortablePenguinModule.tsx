import { useFrame } from '@react-three/fiber';
import { useStopMotionFrame } from '../animation/stopMotion';
import { useRef } from 'react';
import { AdditiveBlending, MathUtils } from 'three';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { ABS_FINISH, PLATE_HEIGHT, STUD_HEIGHT } from '../primitives/legoMetrics';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';
import {
  CHARCOAL, Cylinder, GRAPHITE, Part, STEEL,
} from './moduleParts';

const FRONT = 1.2;
const LED_COLORS = ['#3dff88', '#35e6ff', '#ffd426'];

function ServerLed({ color, index, position }: { color: string; index: number; position: Vec3Tuple }) {
  const motion = useModuleMotion();
  const core = useRef<MeshStandardMaterial>(null);
  const halo = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (!core.current || !halo.current) return;
    // One LED lights up at a time: green -> cyan -> yellow, soft attack and decay.
    const phase = (clock.elapsedTime * 1.35) % 3;
    const distance = Math.abs(((phase - index + 4.5) % 3) - 1.5);
    const on = MathUtils.smoothstep(0.75 - distance, 0, 0.55);
    const level = (0.12 + on) * (1 - 0.7 * motion.dim);
    core.current.emissiveIntensity = 0.15 + level * 3.1;
    (halo.current.material as MeshStandardMaterial).opacity = level * 0.55;
    halo.current.scale.setScalar(0.8 + on * 0.55);
  });

  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[0.048, 16, 12]} />
        <meshStandardMaterial ref={core} color="#10151d" emissive={color} emissiveIntensity={0.2} roughness={0.35} />
      </mesh>
      <mesh ref={halo} position-z={0.012} userData={{ noDim: true }}>
        <circleGeometry args={[0.1, 20]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function ServerRack({ position }: { position: Vec3Tuple }) {
  return (
    <group position={position}>
      <Part size={[0.86, 0.78, 0.07]} color={CHARCOAL} position-z={0.02} radius={0.03} />
      {LED_COLORS.map((color, index) => {
        const y = 0.26 - index * 0.26;
        return (
          <group key={color} position-y={y}>
            <Part size={[0.74, 0.19, 0.05]} color="#3b4555" position-z={0.07} radius={0.02} />
            {[-0.2, -0.1, 0].map((x) => (
              <Part key={x} size={[0.05, 0.1, 0.012]} color={CHARCOAL} position={[x - 0.1, 0, 0.1]} radius={0.004} />
            ))}
            <Part size={[0.12, 0.04, 0.012]} color={STEEL} metal position={[0.04, 0, 0.1]} radius={0.01} />
            <ServerLed color={color} index={index} position={[0.29, 0, 0.1]} />
          </group>
        );
      })}
      {[-1, 1].map((side) => (
        <Cylinder
          key={side}
          radius={0.026}
          height={0.03}
          color={STEEL}
          metal
          rotation-x={Math.PI / 2}
          position={[side * 0.38, 0.35, 0.065]}
        />
      ))}
    </group>
  );
}

function VaultDoor({ position }: { position: Vec3Tuple }) {
  const wheel = useRef<Group>(null);

  useStopMotionFrame((time, _, reduced) => {
    if (!wheel.current || reduced) return;
    // The handle ticks a quarter turn every few seconds, like a combination dial.
    const cycle = time / 3.6;
    const turn = Math.floor(cycle) + MathUtils.smootherstep(cycle % 1, 0.72, 1);
    wheel.current.rotation.z = -turn * (Math.PI / 2);
  });

  return (
    <group position={position}>
      <Cylinder radius={0.45} height={0.08} color="#2a323e" metal rotation-x={Math.PI / 2} position-z={0.02} />
      <Cylinder radius={0.38} height={0.07} color="#4f6f9f" metal rotation-x={Math.PI / 2} position-z={0.05} />
      {Array.from({ length: 8 }, (_, index) => {
        const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <Cylinder
            key={index}
            radius={0.03}
            height={0.04}
            color={STEEL}
            metal
            segments={10}
            rotation-x={Math.PI / 2}
            position={[Math.cos(angle) * 0.415, Math.sin(angle) * 0.415, 0.07]}
          />
        );
      })}
      <mesh position-z={0.088}>
        <torusGeometry args={[0.27, 0.014, 8, 36]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.85} roughness={0.3} />
      </mesh>
      <group ref={wheel} position-z={0.1}>
        {[0, Math.PI / 2].map((angle) => (
          <Part key={angle} size={[0.6, 0.038, 0.038]} color={STEEL} metal rotation-z={angle} radius={0.015} />
        ))}
        {[0, 1, 2, 3].map((index) => {
          const angle = (index * Math.PI) / 2;
          return (
            <mesh key={index} position={[Math.cos(angle) * 0.3, Math.sin(angle) * 0.3, 0]} castShadow>
              <sphereGeometry args={[0.045, 12, 10]} />
              <meshPhysicalMaterial color="#f5c518" {...ABS_FINISH} />
            </mesh>
          );
        })}
      </group>
      <Cylinder radius={0.075} height={0.08} color={STEEL} metal rotation-x={Math.PI / 2} position-z={0.115} />
      {[-0.16, 0.16].map((y) => (
        <Part key={y} size={[0.07, 0.15, 0.09]} color={STEEL} metal position={[-0.5, y, 0.03]} radius={0.015} />
      ))}
    </group>
  );
}

function UsbPlug({ position }: { position: Vec3Tuple }) {
  const plug = useRef<Group>(null);

  useStopMotionFrame((time, _, reduced) => {
    if (plug.current) plug.current.position.z = reduced ? 0 : Math.sin(time * 1.1) * 0.03;
  });

  return (
    <group position={position}>
      <Part size={[0.6, 0.24, 0.16]} color={GRAPHITE} position-z={0.05} radius={0.04} />
      <group ref={plug}>
        <Part size={[0.38, 0.1, 0.5]} color="#c3cad4" metal position-z={0.4} radius={0.018} />
        <Part size={[0.3, 0.03, 0.3]} color="#10151d" position={[0, 0.0, 0.6]} radius={0.005} />
        {[-0.09, 0.09].map((x) => (
          <Part key={x} size={[0.06, 0.012, 0.07]} color="#10151d" position={[x, 0.052, 0.42]} radius={0.004} />
        ))}
        {[-0.1, -0.033, 0.033, 0.1].map((x) => (
          <Part key={x} size={[0.03, 0.01, 0.14]} color="#d9b24c" metal position={[x, 0.017, 0.58]} radius={0.003} />
        ))}
      </group>
      <Part size={[0.12, 0.05, 0.02]} color="#f5c518" position={[0.2, 0.1, 0.136]} radius={0.01} />
    </group>
  );
}

function SideVents({ side }: { side: -1 | 1 }) {
  return (
    <group position={[side * 1.2, 0.76, 0]}>
      {Array.from({ length: 6 }, (_, index) => (
        <Part
          key={index}
          size={[0.026, 0.55, 0.07]}
          color={CHARCOAL}
          position-z={(index - 2.5) * 0.17}
          radius={0.008}
        />
      ))}
    </group>
  );
}

function MiniPenguin({ position }: { position: Vec3Tuple }) {
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const flippers = [useRef<Group>(null), useRef<Group>(null)];

  useStopMotionFrame((sample, _, reduced) => {
    const time = reduced ? 0 : sample;
    if (root.current) {
      root.current.rotation.y = -0.35 + Math.sin(time * 0.8) * 0.28;
      root.current.rotation.z = Math.sin(time * 3.1) * 0.035;
      root.current.position.y = position[1] + Math.abs(Math.sin(time * 3.1)) * 0.018;
    }
    if (head.current) {
      head.current.rotation.z = Math.sin(time * 1.6 + 1.2) * 0.08;
      head.current.rotation.x = Math.sin(time * 2.3) * 0.04;
    }
    for (let index = 0; index < flippers.length; index++) {
      const flipper = flippers[index];
      if (flipper.current) {
        const side = index === 0 ? -1 : 1;
        flipper.current.rotation.z = side * (0.28 + Math.max(0, Math.sin(time * 3.1 + index * Math.PI)) * 0.34);
      }
    }
  });

  return (
    <group ref={root} position={position}>
      {[-0.1, 0.1].map((x) => (
        <Part key={x} size={[0.16, 0.05, 0.25]} color="#f5c518" position={[x, 0.025, 0.06]} radius={0.02} />
      ))}
      <ProceduralBrick position-y={0.04} width={1} depth={1} height={1.04} scale={0.5} color="#14181f" flatTop />
      <Part size={[0.3, 0.36, 0.04]} color="#f4f6f8" position={[0, 0.3, 0.21]} radius={0.02} />
      {[-1, 1].map((side, index) => (
        <group key={side} ref={flippers[index]} position={[side * 0.215, 0.5, 0]}>
          <Part size={[0.07, 0.36, 0.2]} color="#14181f" position-y={-0.16} radius={0.03} />
        </group>
      ))}
      <group ref={head} position-y={0.56}>
        <ProceduralBrick width={1} depth={1} height={0.68} scale={0.5} color="#14181f" />
        {[-0.09, 0.09].map((x) => (
          <group key={x} position={[x, 0.2, 0.2]}>
            <Part size={[0.095, 0.095, 0.03]} color="#ffffff" radius={0.012} />
            <Part size={[0.045, 0.05, 0.03]} color="#0a0d12" position={[0, 0, 0.012]} radius={0.008} />
          </group>
        ))}
        <Part size={[0.13, 0.065, 0.13]} color="#f5a600" position={[0, 0.13, 0.26]} radius={0.015} />
      </group>
    </group>
  );
}

export function PortablePenguinModule({ project }: ModuleProps) {
  return (
    <group>
      <ProceduralBrick width={3} depth={3} height={PLATE_HEIGHT} color={GRAPHITE} flatTop />
      <ProceduralBrick position-y={PLATE_HEIGHT} width={3} depth={3} height={0.88} color={project.color} />
      <ServerRack position={[-0.72, 0.76, FRONT]} />
      <VaultDoor position={[0.42, 0.76, FRONT]} />
      <UsbPlug position={[0.42, 0.16, FRONT]} />
      <SideVents side={-1} />
      <SideVents side={1} />
      <MiniPenguin position={[0.8, 1.2 + STUD_HEIGHT - 0.02, 0.8]} />
    </group>
  );
}
