import { useFrame } from '@react-three/fiber';
import { useStopMotionFrame } from '../animation/stopMotion';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils } from 'three';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { BRICK_HEIGHT, PLATE_HEIGHT } from '../primitives/legoMetrics';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';
import {
  CHARCOAL, Cylinder, GRAPHITE, LEGO_RED, LEGO_YELLOW, Part, Rod, STEEL,
} from './moduleParts';
import { createBeltTexture, createTimelineTexture } from './moduleTextures';

const ISLAND_TOP = PLATE_HEIGHT;
const BELT_X = -0.85;
const BELT_TOP = 0.522;
const BELT_START = -0.72;
const BELT_END = 0.8;
const SILENCE_COUNT = 6;
const SILENCE_PERIOD = 5;
const SILENCE_COLORS = ['#9ca3af', '#b7bdc8', '#8b93a1'];

function SilenceBrick({ index }: { index: number }) {
  const group = useRef<Group>(null);
  const long = index % 3 === 1;

  useStopMotionFrame((sample, _, reduced) => {
    if (!group.current) return;
    const progress = (((reduced ? 0 : sample) / SILENCE_PERIOD) + index / SILENCE_COUNT) % 1;
    const ride = Math.min(progress / 0.86, 1);
    const fall = MathUtils.clamp((progress - 0.86) / 0.14, 0, 1);
    const appear = MathUtils.smoothstep(progress, 0, 0.05);
    const vanish = 1 - MathUtils.smoothstep(fall, 0.5, 1);

    group.current.position.set(
      BELT_X,
      BELT_TOP - 0.3 * fall * fall,
      MathUtils.lerp(BELT_START, BELT_END - 0.02, ride) + fall * 0.26,
    );
    group.current.rotation.x = fall * 1.25;
    group.current.scale.setScalar(Math.max(0.0001, appear * vanish));
  });

  return (
    <group ref={group}>
      <ProceduralBrick
        width={1}
        depth={long ? 2 : 1}
        height={BRICK_HEIGHT * 0.8}
        scale={0.4}
        color={SILENCE_COLORS[index % SILENCE_COLORS.length]}
      />
    </group>
  );
}

function ConveyorBelt() {
  const belt = useMemo(createBeltTexture, []);
  const scanner = useRef<Mesh>(null);
  belt.repeat.set(1, 5);

  useEffect(() => () => belt.dispose(), [belt]);

  useStopMotionFrame((sample, delta, reduced) => {
    if (reduced) return;
    // Matches the bricks' travel speed: the belt surface advances toward +z.
    belt.offset.y += delta * (BELT_END - BELT_START) / SILENCE_PERIOD / 0.86 * (5 / 1.5);
    if (scanner.current) {
      scanner.current.position.y = BELT_TOP + 0.08 + (Math.sin(sample * 2.4) * 0.5 + 0.5) * 0.3;
    }
  });

  return (
    <group position-x={BELT_X}>
      <Part size={[0.46, 0.2, 1.62]} color="#303845" position={[0, ISLAND_TOP + 0.1, 0.05]} radius={0.04} />
      <mesh position={[0, BELT_TOP, 0.05]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[0.36, 1.5]} />
        <meshStandardMaterial map={belt} roughness={0.7} />
      </mesh>
      {[-1, 1].map((side) => (
        <Part key={side} size={[0.04, 0.12, 1.62]} color={LEGO_YELLOW} position={[side * 0.235, ISLAND_TOP + 0.2, 0.05]} radius={0.015} />
      ))}
      {[-0.7, 0.8].map((z) => (
        <Cylinder key={z} radius={0.095} height={0.4} color={STEEL} metal rotation-z={Math.PI / 2} position={[0, BELT_TOP - 0.05, z]} segments={16} />
      ))}
      {/* Silence scanner arch */}
      {[-1, 1].map((side) => (
        <Part key={side} size={[0.06, 0.62, 0.07]} color={LEGO_RED} position={[side * 0.27, ISLAND_TOP + 0.31, -0.4]} radius={0.02} />
      ))}
      <Part size={[0.6, 0.08, 0.1]} color={LEGO_RED} position={[0, ISLAND_TOP + 0.64, -0.4]} radius={0.025} />
      <mesh ref={scanner} position={[0, BELT_TOP + 0.2, -0.4]} userData={{ noDim: true }}>
        <boxGeometry args={[0.46, 0.012, 0.03]} />
        <meshBasicMaterial color="#ff4d4d" toneMapped={false} />
      </mesh>
    </group>
  );
}

function SilenceBin() {
  return (
    <group position={[BELT_X, 0, 1.2]}>
      <Part size={[0.58, 0.04, 0.5]} color={GRAPHITE} position-y={0.19} radius={0.01} />
      {[-1, 1].map((side) => (
        <Part key={side} size={[0.04, 0.3, 0.5]} color="#4b5563" position={[side * 0.27, 0.34, 0]} radius={0.01} />
      ))}
      <Part size={[0.58, 0.3, 0.04]} color="#4b5563" position={[0, 0.34, 0.23]} radius={0.01} />
      <Part size={[0.2, 0.08, 0.18]} color="#9ca3af" position={[-0.1, 0.25, 0.02]} radius={0.02} rotation-y={0.4} />
      <Part size={[0.16, 0.07, 0.16]} color="#b7bdc8" position={[0.12, 0.24, -0.06]} radius={0.02} rotation-y={-0.3} />
    </group>
  );
}

function TimelineMonitor({ position }: { position: Vec3Tuple }) {
  const texture = useMemo(createTimelineTexture, []);
  const playhead = useRef<Group>(null);
  const progress = useRef<Mesh>(null);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(({ clock }) => {
    const cycle = (clock.elapsedTime / 7) % 1;
    if (playhead.current) playhead.current.position.x = MathUtils.lerp(-0.545, 0.671, cycle);
    if (progress.current) {
      progress.current.scale.x = Math.max(0.0001, cycle);
      progress.current.position.x = -0.62 + (1.24 * cycle) / 2;
    }
  });

  return (
    <group position={position}>
      <ProceduralBrick width={2} depth={1} height={0.22} color={CHARCOAL} flatTop />
      <Part size={[0.17, 0.34, 0.1]} color={GRAPHITE} position-y={0.37} radius={0.03} />
      <group position-y={0.84 + 0.46} rotation-x={-0.08}>
        <Part size={[1.5, 0.92, 0.1]} color={CHARCOAL} radius={0.05} />
        <mesh position-z={0.052}>
          <planeGeometry args={[1.38, 0.8]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        <group ref={playhead} position-z={0.06} userData={{ noDim: true }}>
          <mesh position-y={0.015}>
            <boxGeometry args={[0.012, 0.5, 0.008]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          <mesh position-y={0.28}>
            <boxGeometry args={[0.05, 0.035, 0.008]} />
            <meshBasicMaterial color="#ff5a5a" toneMapped={false} />
          </mesh>
        </group>
        <mesh ref={progress} position={[-0.62, -0.395, 0.058]} userData={{ noDim: true }}>
          <boxGeometry args={[1.24, 0.016, 0.006]} />
          <meshBasicMaterial color="#7ff2b2" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function VideoCamera({ position }: { position: Vec3Tuple }) {
  const motion = useModuleMotion();
  const reels = [useRef<Group>(null), useRef<Group>(null)];
  const recLight = useRef<MeshStandardMaterial>(null);

  useStopMotionFrame((sample, _, reduced) => {
    const time = reduced ? 0 : sample;
    if (reels[0].current) reels[0].current.rotation.x = time * 1.6;
    if (reels[1].current) reels[1].current.rotation.x = time * 1.31 + 1;
  });
  useFrame(({ clock }) => {
    if (recLight.current) {
      recLight.current.emissiveIntensity = (Math.sin(clock.elapsedTime * 3.1) > 0 ? 3 : 0.25) * (1 - 0.7 * motion.dim);
    }
  });

  const legs: Vec3Tuple[] = [0, 1, 2].map((index) => {
    const angle = index * ((Math.PI * 2) / 3) + 0.5;
    return [Math.cos(angle) * 0.36, ISLAND_TOP + 0.08, Math.sin(angle) * 0.36];
  });
  const legTop: Vec3Tuple = [0, 0.82, 0];

  return (
    <group position={position} rotation-y={-0.75}>
      {legs.map((foot, index) => (
        <Rod key={index} from={legTop} to={foot} radius={0.022} color={STEEL} metal />
      ))}
      <Part size={[0.24, 0.05, 0.24]} color={CHARCOAL} position-y={0.84} radius={0.02} />
      <group position-y={1.04}>
        <Part size={[0.46, 0.34, 0.62]} color={GRAPHITE} radius={0.06} />
        <Part size={[0.465, 0.06, 0.4]} color={LEGO_RED} position={[0, 0.02, -0.04]} radius={0.02} />
        <Cylinder radius={0.13} height={0.3} color="#0f1319" rotation-x={Math.PI / 2} position-z={0.44} />
        <Cylinder radius={0.17} radiusBottom={0.13} height={0.12} color="#0f1319" rotation-x={Math.PI / 2} position-z={0.62} />
        <Cylinder radius={0.095} height={0.02} color="#7fc0ff" metal rotation-x={Math.PI / 2} position-z={0.56} />
        <Part size={[0.1, 0.14, 0.26]} color={CHARCOAL} position={[0.28, 0.03, -0.02]} radius={0.03} />
        <Part size={[0.32, 0.04, 0.05]} color={STEEL} metal position={[0, 0.22, 0.04]} radius={0.015} />
        {[-1, 1].map((side) => (
          <Part key={side} size={[0.035, 0.08, 0.035]} color={STEEL} metal position={[side * 0.14, 0.2, 0.04]} radius={0.01} />
        ))}
        <mesh position={[-0.14, 0.13, -0.3]}>
          <sphereGeometry args={[0.032, 12, 10]} />
          <meshStandardMaterial ref={recLight} color="#3a0d0d" emissive="#ff2222" emissiveIntensity={0.25} />
        </mesh>
        {[[-0.06, 0.41, -0.15], [-0.06, 0.34, 0.14]].map(([x, y, z], index) => (
          <group key={index} ref={reels[index]} position={[x, y, z]}>
            <Cylinder radius={0.17} height={0.05} color="#10151d" rotation-z={Math.PI / 2} segments={28} />
            {[0, 1, 2].map((spoke) => (
              <Part
                key={spoke}
                size={[0.056, 0.05, 0.3]}
                color={LEGO_YELLOW}
                position-x={0}
                rotation-x={(spoke * Math.PI) / 3}
                radius={0.012}
              />
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

function Clapperboard({ position }: { position: Vec3Tuple }) {
  const stick = useRef<Group>(null);

  useStopMotionFrame((time, _, reduced) => {
    if (!stick.current) return;
    const cycle = reduced ? 0 : (time % 3.4) / 3.4;
    // Open slowly, snap shut: the "cut" that trims each silence.
    const open = cycle < 0.78 ? MathUtils.smootherstep(cycle, 0, 0.45) * 0.55 : 0.55 * (1 - MathUtils.smoothstep(cycle, 0.78, 0.84));
    stick.current.rotation.z = open;
  });

  return (
    <group position={position} rotation-y={0.25}>
      <Part size={[0.42, 0.3, 0.035]} color="#12161d" position-y={0.15} radius={0.012} />
      {[-0.14, 0, 0.14].map((x) => (
        <Part key={x} size={[0.1, 0.012, 0.012]} color="#e5e7eb" position={[x, 0.1, 0.02]} radius={0.003} />
      ))}
      <group ref={stick} position={[-0.21, 0.31, 0]}>
        <group position-x={0.21}>
          <Part size={[0.42, 0.07, 0.04]} color="#12161d" radius={0.012} />
          {[-0.15, -0.05, 0.05, 0.15].map((x, index) => (
            <Part key={x} size={[0.06, 0.072, 0.042]} color={index % 2 ? '#12161d' : '#f4f6f8'} position-x={x} radius={0.004} rotation-z={0.5} />
          ))}
        </group>
      </group>
    </group>
  );
}

export function AutoCutModule({ project }: ModuleProps) {
  return (
    <group>
      <ProceduralBrick width={3} depth={2} height={PLATE_HEIGHT} color={project.color} />
      <ConveyorBelt />
      {Array.from({ length: SILENCE_COUNT }, (_, index) => <SilenceBrick key={index} index={index} />)}
      <SilenceBin />
      <TimelineMonitor position={[0.12, ISLAND_TOP, -0.52]} />
      <VideoCamera position={[0.84, 0, 0.28]} />
      <Clapperboard position={[0.18, 0.5, 0.58]} />
    </group>
  );
}
