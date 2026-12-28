import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { RoundedBox, Text } from '@react-three/drei';
import { useStopMotionFrame } from '../animation/stopMotion';
import { Suspense, useLayoutEffect, useRef } from 'react';
import { LatheGeometry, MathUtils, Matrix4, Vector2 } from 'three';
import type { Group, InstancedMesh } from 'three';
import { STACK_LAYERS } from '../../data/stack';
import type { StackLayer } from '../../data/stack';
import { TRANSLATIONS } from '../../i18n/translations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { ProceduralMinifig } from '../primitives/ProceduralMinifig';
import { ABS_FINISH, BRICK_HEIGHT, PLATE_HEIGHT, STUD_PITCH } from '../primitives/legoMetrics';
import { snapOffset, useAssemblyTime } from './assemblyMotion';

const LAYERS = [...STACK_LAYERS].sort((first, second) => second.orderFromTop - first.orderFromTop);
const WIDTH = 7;
const DEPTH = 4;
const LAYER_HEIGHT = BRICK_HEIGHT + PLATE_HEIGHT;
const TOWER_X = -0.8;
const FRONT = DEPTH * STUD_PITCH / 2;
const STEEL = '#818a98';
const DARK_STEEL = '#657180';

// Technic pin: shaft with a flared cap at each end (axis is local Y).
const PIN_GEOMETRY = new LatheGeometry([
  new Vector2(0, -0.11), new Vector2(0.05, -0.11), new Vector2(0.052, -0.088), new Vector2(0.032, -0.082),
  new Vector2(0.032, 0.082), new Vector2(0.052, 0.088), new Vector2(0.05, 0.11), new Vector2(0, 0.11),
], 12);

type PinAxis = 'x' | 'z';
const PIN_POINTS: [number, number, number, PinAxis][] = [];
for (const x of [-0.4, 0.4]) {
  for (const z of [-0.8, 0.8]) {
    for (const y of [PLATE_HEIGHT + 0.5, PLATE_HEIGHT + 1.45, 1.18]) PIN_POINTS.push([x, y, z, 'x']);
  }
}
for (let rung = 0; rung < 6; rung++) {
  for (const x of [-0.27, 0.27]) PIN_POINTS.push([x, PLATE_HEIGHT + 0.24 + rung * 0.34, 1.08, 'z']);
}

function TechnicPins() {
  const pins = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = pins.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    PIN_POINTS.forEach(([x, y, z, axis], index) => {
      if (axis === 'x') matrix.makeRotationZ(Math.PI / 2);
      else matrix.makeRotationX(Math.PI / 2);
      matrix.setPosition(x, y, z);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh ref={pins} args={[PIN_GEOMETRY, undefined, PIN_POINTS.length]} castShadow>
      <meshPhysicalMaterial color="#1e64c8" {...ABS_FINISH} />
    </instancedMesh>
  );
}

function LayerLabels({ layer }: { layer: StackLayer }) {
  const locale = usePortfolioStore((state) => state.locale);
  const theme = usePortfolioStore((state) => state.theme);
  const localized = TRANSLATIONS[locale].step2.stackLayers[layer.id];
  const isLightYellow = layer.id === 'languages' && theme === 'light';
  const ink = isLightYellow ? '#1c1505' : '#ffffff';
  const technologies = localized.items.join(' · ');

  return (
    <group position={[0, 0, FRONT + 0.028]}>
      <Text
        position-y={0.89}
        fontSize={0.32}
        fontWeight={700}
        outlineWidth={isLightYellow ? '1.5%' : 0.014}
        outlineColor={isLightYellow ? ink : '#0f172a'}
        outlineOpacity={isLightYellow ? 1 : 0.38}
        color={ink}
        anchorX="center"
        anchorY="middle"
        maxWidth={4.6}
        textAlign="center"
        sdfGlyphSize={128}
      >
        {localized.title}
        <meshBasicMaterial color={ink} toneMapped={false} />
      </Text>
      <Text
        position-y={0.41}
        fontSize={0.23}
        fontWeight={600}
        lineHeight={1.18}
        letterSpacing={0.015}
        outlineWidth={isLightYellow ? 0 : 0.01}
        outlineColor="#0f172a"
        outlineOpacity={0.38}
        color={ink}
        anchorX="center"
        anchorY="middle"
        maxWidth={4.62}
        textAlign="center"
        sdfGlyphSize={128}
      >
        {technologies}
        <meshBasicMaterial color={ink} toneMapped={false} />
      </Text>
    </group>
  );
}


function TowerLayer({
  layer, index, clock,
}: {
  layer: StackLayer;
  index: number;
  clock: ReturnType<typeof useAssemblyTime>;
}) {
  const group = useRef<Group>(null);
  const separation = useRef(0);
  const rest = PLATE_HEIGHT + index * LAYER_HEIGHT;
  const drop = 1.48 + index * 0.19;

  useStopMotionFrame((_, delta, reduced) => {
    if (!group.current) return;
    const target = usePortfolioStore.getState().isExploded ? 1 : 0;
    const next = reduced ? target : MathUtils.damp(separation.current, target, 9, delta);
    separation.current = Math.abs(next - target) < 0.002 ? target : next;
    group.current.position.y = rest + separation.current * index * 0.68
      + snapOffset(clock.current, 0.05 + index * 0.29, drop, 0.36, 0.18);
  });

  return (
    <group ref={group} position={[TOWER_X, rest + drop, 0]}>
      <ProceduralBrick width={WIDTH} depth={DEPTH} height={LAYER_HEIGHT} color={layer.hex} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <ProceduralBrick
            width={2}
            depth={1}
            height={PLATE_HEIGHT}
            position={[side * (WIDTH * STUD_PITCH / 2 - 0.015), 0.63, -0.23]}
            rotation-z={-side * Math.PI / 2}
            scale={0.49}
            color={layer.hex}
          />
          <ProceduralBrick
            width={1}
            depth={1}
            height={PLATE_HEIGHT}
            position={[side * 2.52, 0.61, FRONT - 0.012]}
            rotation-x={Math.PI / 2}
            scale={0.31}
            color={layer.hex}
          />
        </group>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 2.4, LAYER_HEIGHT / 2, FRONT - 0.001]}>
          <boxGeometry args={[0.014, LAYER_HEIGHT - 0.12, 0.006]} />
          <meshBasicMaterial color="#0f172a" transparent opacity={0.3} toneMapped={false} />
        </mesh>
      ))}
      <Suspense fallback={null}>
        <LayerLabels layer={layer} />
      </Suspense>
    </group>
  );
}

function Scaffold() {
  const platform = PLATE_HEIGHT * 7;
  return (
    <group position-x={3.2}>
      <TechnicPins />
      {[-0.4, 0.4].map((x) => (
        <group key={x}>
          {[-0.8, 0.8].map((z) => (
            <group key={z} position={[x, PLATE_HEIGHT, z]}>
              <ProceduralBrick width={1} depth={1} height={PLATE_HEIGHT} scale={0.55} color={DARK_STEEL} />
              <RoundedBox args={[0.13, platform - PLATE_HEIGHT, 0.13]} position-y={(platform - PLATE_HEIGHT) / 2} radius={0.025} castShadow receiveShadow>
                <meshPhysicalMaterial color={STEEL} {...ABS_FINISH} />
              </RoundedBox>
              {[0.55, platform - PLATE_HEIGHT - 0.05].map((y) => (
                <RoundedBox key={y} args={[0.19, 0.06, 0.19]} position-y={y} radius={0.02} castShadow>
                  <meshPhysicalMaterial color={DARK_STEEL} {...ABS_FINISH} />
                </RoundedBox>
              ))}
            </group>
          ))}
          <RoundedBox args={[0.11, 1.87, 0.11]} position={[x, 1.28, 0]} rotation-x={0.7} radius={0.02} castShadow>
            <meshPhysicalMaterial color={STEEL} {...ABS_FINISH} />
          </RoundedBox>
          <RoundedBox args={[0.13, 0.13, 1.72]} position={[x, 1.18, 0]} radius={0.023} castShadow>
            <meshPhysicalMaterial color={DARK_STEEL} {...ABS_FINISH} />
          </RoundedBox>
        </group>
      ))}
      <ProceduralBrick
        width={2}
        depth={3}
        height={PLATE_HEIGHT}
        position-y={platform}
        color="#9da7b4"
      />
      <ProceduralMinifig
        pose="standing"
        position={[0, platform + PLATE_HEIGHT, 0]}
        rotation-y={-0.42}
        scale={0.72}
        heldPiece={<ProceduralBrick width={1} depth={1} height={PLATE_HEIGHT} scale={0.43} color="#f5c518" />}
      />

      <group position={[0, PLATE_HEIGHT, 1.08]}>
        {[-0.27, 0.27].map((x) => (
          <RoundedBox
            key={x}
            args={[0.105, platform, 0.105]}
            position={[x, platform / 2, 0]}
            radius={0.02}
            castShadow
          >
            <meshPhysicalMaterial color={DARK_STEEL} {...ABS_FINISH} />
          </RoundedBox>
        ))}
        {Array.from({ length: 6 }, (_, index) => (
          <RoundedBox
            key={index}
            args={[0.55, 0.09, 0.105]}
            position-y={0.24 + index * 0.34}
            radius={0.024}
            castShadow
          >
            <meshPhysicalMaterial color="#bdc5ce" {...ABS_FINISH} />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}

export function StackTowerScene() {
  const assembly = useAssemblyTime(2);
  return (
    <>
      <ProceduralBrick width={11} depth={6} height={PLATE_HEIGHT} color="#cbd1d8" />
      <Scaffold />
      <LegoLightFixture variant="flood" position={[3.55, PLATE_HEIGHT * 8, 0.86]} power={12} />
      <LegoLightFixture variant="flood" position={[-3.74, PLATE_HEIGHT, 1.74]} rotation-y={2.8} power={17} />
      {LAYERS.map((layer, index) => (
        <TowerLayer key={layer.id} layer={layer} index={index} clock={assembly} />
      ))}
    </>
  );
}
