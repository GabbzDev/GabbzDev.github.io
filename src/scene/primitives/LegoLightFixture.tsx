import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeElements } from '@react-three/fiber';
import { AdditiveBlending, DataTexture, LinearFilter, MathUtils } from 'three';
import type { Group, MeshStandardMaterial, PointLight, SpriteMaterial } from 'three';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { prefersReducedMotion, snapImpact, useStopMotionFrame } from '../animation/stopMotion';
import { Cylinder, GRAPHITE, Rod, STEEL } from '../modules/moduleParts';

function makeHalo() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) * 2 / size - 1;
    const y = (Math.floor(i / size) + 0.5) * 2 / size - 1;
    pixels.set([255, 255, 255, 255 * Math.max(0, 1 - Math.hypot(x, y)) ** 2], i * 4);
  }
  const texture = new DataTexture(pixels, size, size);
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
const haloTexture = makeHalo();

type Props = ThreeElements['group'] & {
  variant: 'desk' | 'flood' | 'stud';
  power?: number;
};

export function LegoLightFixture({ variant, power = 0, ...placement }: Props) {
  const body = useRef<Group>(null!);
  const lens = useRef<MeshStandardMaterial>(null!);
  const glow = useRef<SpriteMaterial>(null!);
  const light = useRef<PointLight>(null);
  const activation = useRef(usePortfolioStore.getState().theme === 'dark' ? 1 : 0);
  const elapsed = useRef(activation.current === 1 ? 0.15 : 0);
  const pose = useRef({ target: activation.current, scale: activation.current, from: activation.current, time: Infinity });
  const stud = variant === 'stud';
  const desk = variant === 'desk';

  useFrame((_, delta) => {
    const night = usePortfolioStore.getState().theme === 'dark';
    elapsed.current = night ? elapsed.current + delta : 0;
    const t = elapsed.current;
    activation.current = MathUtils.damp(activation.current, night ? 1 : 0, 12, delta);
    const ignition = 1 - (prefersReducedMotion() ? 0 : Math.max(0, 1 - t / 0.15) * (1 - Math.cos(t * 125)) * 0.18);
    const brightness = activation.current * ignition;
    lens.current.emissiveIntensity = brightness * 1.85;
    glow.current.opacity = brightness * 0.4;
    glow.current.visible = brightness > 0.002;
    if (light.current) light.current.intensity = power * brightness;
  });

  useStopMotionFrame((_, delta, reduced) => {
    if (stud || reduced) {
      body.current.scale.y = 1;
      return;
    }
    const target = usePortfolioStore.getState().theme === 'dark' ? 1 : 0;
    const motion = pose.current;
    if (motion.target !== target) {
      motion.from = motion.scale;
      motion.target = target;
      motion.time = 0;
    } else {
      motion.time += delta;
    }
    motion.scale = target + snapImpact(motion.time, 0, motion.from - target, 0.24, target * 0.19);
    body.current.scale.y = 0.68 + motion.scale * 0.32;
  });

  return (
    <group {...placement}>
      <group ref={body}>
        <Cylinder radius={stud ? 0.13 : 0.22} height={0.10} position-y={0.05} color={GRAPHITE} />
        {!stud && (
          <>
            <Rod from={[0, 0.1, 0]} to={[0, 0.78, 0]} radius={0.071} color={STEEL} />
            <Cylinder radius={0.115} height={0.16} rotation-x={Math.PI / 2} position-y={0.78} color={GRAPHITE} />
            {desk && <Rod from={[0, 0.78, 0]} to={[0.39, 1.12, 0]} radius={0.065} color={STEEL} />}
          </>
        )}
        <group position={stud ? [0, 0.16, 0] : desk ? [0.39, 1.12, 0] : [0, 0.83, 0]}
          rotation-z={stud ? 0 : desk ? 2.55 : 1.35}>
          {!stud && <Cylinder radius={0.21} height={0.24} color={GRAPHITE} />}
          <mesh position-y={stud ? 0 : 0.14}>
            <cylinderGeometry args={[stud ? 0.098 : 0.177, stud ? 0.12 : 0.18, stud ? 0.14 : 0.06, 16]} />
            <meshStandardMaterial ref={lens} color="#de842f" transparent opacity={0.9} roughness={0.23}
              emissive="#ff7a1a" emissiveIntensity={0} toneMapped={false} />
          </mesh>
          <sprite position-y={stud ? 0.09 : 0.2} scale={stud ? 0.8 : 1.5}>
            <spriteMaterial ref={glow} map={haloTexture} color="#ffb366" transparent opacity={0}
              blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
          {power > 0 && <pointLight ref={light} position-y={0.32} color="#ff8c2e" intensity={0} distance={9} castShadow={false} />}
        </group>
      </group>
    </group>
  );
}
