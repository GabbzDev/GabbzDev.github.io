import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, RoundedBox } from '@react-three/drei';
import type { Group } from 'three';

const LEGO_YELLOW = '#F5C518';

const STUD_POSITIONS: [number, number, number][] = [
  [-0.5, 0.54, -0.5],
  [0.5, 0.54, -0.5],
  [-0.5, 0.54, 0.5],
  [0.5, 0.54, 0.5],
];

function HelloBrick() {
  const groupRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.6;
    groupRef.current.position.y = Math.sin(performance.now() * 0.002) * 0.08;
  });

  return (
    <group ref={groupRef} rotation={[0.25, 0.6, 0]}>
      <RoundedBox args={[2, 0.9, 2]} radius={0.07} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial
          color={LEGO_YELLOW}
          roughness={0.28}
          metalness={0.05}
        />
      </RoundedBox>

      {STUD_POSITIONS.map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, z]} castShadow receiveShadow>
          <cylinderGeometry args={[0.31, 0.31, 0.2, 32]} />
          <meshStandardMaterial
            color={LEGO_YELLOW}
            roughness={0.28}
            metalness={0.05}
          />
        </mesh>
      ))}
    </group>
  );
}

export function StageCanvas() {
  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [3.2, 2.4, 3.8], fov: 38 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#FFFFFF']} />

        <ambientLight intensity={0.7} />
        <hemisphereLight args={['#FFFFFF', '#E5E7EB', 0.6]} />
        <directionalLight
          position={[5, 8, 6]}
          intensity={1.35}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-4, 3, -3]} intensity={0.45} />

        <HelloBrick />

        <ContactShadows
          position={[0, -0.85, 0]}
          opacity={0.32}
          scale={8}
          blur={2.4}
          far={3}
          color="#111827"
        />
      </Canvas>
    </div>
  );
}
