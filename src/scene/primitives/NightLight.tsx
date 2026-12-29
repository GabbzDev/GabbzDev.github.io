import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils } from 'three';
import type { PointLight } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { usePortfolioStore } from '../../store/usePortfolioStore';

/** Warm spill of a studio flood, placed where the beam lands; it only burns in dark mode. */
export function NightLight({ position, power, distance = 8 }: { position: Vec3Tuple; power: number; distance?: number }) {
  const light = useRef<PointLight>(null);
  const strength = useRef(usePortfolioStore.getState().theme === 'dark' ? 1 : 0);

  useFrame((_, delta) => {
    if (!light.current) return;
    const target = usePortfolioStore.getState().theme === 'dark' ? 1 : 0;
    const next = MathUtils.damp(strength.current, target, 10, delta);
    strength.current = Math.abs(next - target) < 0.001 ? target : next;
    light.current.intensity = power * strength.current;
  });

  return (
    <pointLight ref={light} position={position} color="#ff9438" intensity={0} decay={2} distance={distance} castShadow={false} />
  );
}
