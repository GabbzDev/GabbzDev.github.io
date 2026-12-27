import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { useFrame, useThree } from '@react-three/fiber';
import { useStopMotionFrame } from '../animation/stopMotion';
import type { ThreeElements } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, Vector2 } from 'three';
import type { Group, PointLight } from 'three';
import { EXPERIENCES } from '../../data/experience';
import type { ExperienceItem } from '../../data/experience';
import { PROFILE } from '../../data/profile';
import type { Vec3Tuple } from '../../data/projects';
import { TRANSLATIONS } from '../../i18n/translations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { Cylinder, GRAPHITE, LEGO_YELLOW, Part } from '../modules/moduleParts';
import { createGreetingTexture, createPlacardTexture } from '../modules/moduleTextures';
import { RoundBaseplate } from '../modules/RoundBaseplate';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { ProceduralMinifig } from '../primitives/ProceduralMinifig';
import { ABS_FINISH, PLATE_HEIGHT } from '../primitives/legoMetrics';

export const FAREWELL_FRAME = { center: [0, 1.42, 0] as Vec3Tuple, radius: 3.72 };

const CERAMIC_PROFILE = [
  [0, 0], [0.14, 0], [0.17, 0.035], [0.19, 0.28], [0.181, 0.31],
  [0.154, 0.31], [0.145, 0.07], [0, 0.07],
].map(([radius, height]) => new Vector2(radius, height));

function Desk() {
  const greeting = useMemo(() => createGreetingTexture(PROFILE.brand), []);
  useEffect(() => () => greeting.dispose(), [greeting]);

  return (
    <group position={[-0.68, 0, -0.45]} rotation-y={0.16}>
      {[-0.78, 0.78].map((x) => (
        <group key={x} position-x={x}>
          <Part size={[0.31, 0.12, 1.16]} position-y={0.06} color={GRAPHITE} />
          <Part size={[0.2, 0.88, 0.68]} position-y={0.52} color="#607185" />
        </group>
      ))}
      <Part size={[2.26, 0.18, 1.32]} position-y={1.01} color="#e5e7eb" />
      <Part size={[2.21, 0.045, 0.045]} position={[0, 0.97, 0.669]} color={LEGO_YELLOW} />
      <LegoLightFixture variant="desk" position={[0.88, 1.1, -0.44]} scale={0.65} rotation-y={-1.55} power={8} />
      <group position={[-0.2, 1.1, -0.32]} rotation-y={0.18}>
        <Part size={[0.58, 0.073, 0.38]} position-y={0.037} color={GRAPHITE} />
        <Part size={[0.16, 0.42, 0.14]} position-y={0.2} color={GRAPHITE} />
        <Part size={[1.48, 0.88, 0.14]} position={[0, 0.69, 0.07]} color="#172333" radius={0.055} />
        <mesh position={[0, 0.7, 0.145]}>
          <planeGeometry args={[1.34, 1.34 * 9 / 16]} />
          <meshBasicMaterial map={greeting} toneMapped={false} />
        </mesh>
      </group>
      <Part size={[0.98, 0.055, 0.32]} position={[-0.23, 1.128, 0.33]} color={GRAPHITE} />
      {[0.26, 0.34, 0.42].flatMap((z) => Array.from({ length: 9 }, (_, index) => (
        <Part key={`${z},${index}`} size={[0.073, 0.025, 0.057]} color="#adb9c8"
          position={[-0.63 + index * 0.1, 1.16, z]} radius={0.006} />
      )))}
      <group position={[0.77, 1.1, 0.27]} rotation-y={0.24}>
        <mesh castShadow>
          <latheGeometry args={[CERAMIC_PROFILE, 32]} />
          <meshPhysicalMaterial color={LEGO_YELLOW} {...ABS_FINISH} />
        </mesh>
        <mesh position={[0.186, 0.15, 0]} castShadow>
          <torusGeometry args={[0.081, 0.026, 10, 20]} />
          <meshPhysicalMaterial color={LEGO_YELLOW} {...ABS_FINISH} />
        </mesh>
        <Cylinder radius={0.153} height={0.02} color="#533321" position-y={0.245} />
      </group>
    </group>
  );
}

function ContactPlacard() {
  const locale = usePortfolioStore((state) => state.locale);
  const gl = useThree((state) => state.gl);
  const placardTitle = TRANSLATIONS[locale].step4.contactPlacardTitle;
  const contact = useMemo(() => {
    const texture = createPlacardTexture({
      title: placardTitle,
      email: PROFILE.contact.email,
      footer: PROFILE.contact.githubHandle,
    });
    texture.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
    return texture;
  }, [gl, placardTitle]);
  useEffect(() => () => contact.dispose(), [contact]);

  return (
    <group position={[-0.87, 0, 1.22]} rotation-y={0.22}>
      <ProceduralBrick width={2} depth={1} height={0.16} flatTop color={GRAPHITE} imperfections={false} />
      <group position-y={0.71} rotation-x={-0.4}>
        <Part size={[2.28, 1.275, 0.12]} color={GRAPHITE} imperfections={false} />
        <mesh position-z={0.064}>
          <planeGeometry args={[2.1, 2.1 * 9 / 16]} />
          <meshBasicMaterial map={contact} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

const EMBLEM_POSITIONS: Record<string, Vec3Tuple> = {
  'undb-software-house': [-2.23, 2.19, -0.87],
  lasete: [0.65, 2.43, -1.64],
  kodland: [2.03, 1.63, -0.51],
};

function JourneyEmblem({ experience, position }: { experience: ExperienceItem; position: Vec3Tuple }) {
  const emblem = useRef<Group>(null);
  const { id, accentColor } = experience;
  useStopMotionFrame((sample, _, reduced) => {
    if (!emblem.current) return;
    const time = reduced ? 0 : sample * 1.2 + position[0];
    emblem.current.position.y = position[1] + Math.sin(time) * 0.11;
    emblem.current.rotation.y = 0.16 + (reduced ? 0 : Math.cos(time * 0.68) * 0.2);
    emblem.current.rotation.z = Math.sin(time * 0.8) * 0.08;
  });

  return (
    <group ref={emblem} position={position}>
      {id === 'undb-software-house' && (
        <>
          <Part size={[0.76, 0.15, 0.09]} position-z={-0.15} color={GRAPHITE} />
          <Part size={[0.83, 0.33, 0.31]} color={accentColor} radius={0.1} />
          <Part size={[0.71, 0.24, 0.09]} position-z={0.15} color="#162e30" radius={0.05} />
          {[-0.18, 0.18].map((x) => (
            <Part key={x} size={[0.22, 0.07, 0.025]} position={[x, 0.01, 0.199]} color="#9ff6dd" />
          ))}
        </>
      )}
      {id === 'lasete' && (
        <>
          <Part size={[0.51, 0.39, 0.15]} position-y={0.05} color={accentColor} radius={0.055} />
          <Part size={[0.32, 0.32, 0.14]} position-y={-0.12} rotation-z={Math.PI / 4} color={accentColor} />
          <Part size={[0.32, 0.23, 0.07]} position={[0, 0.035, 0.073]} color="#142437" />
          <Part size={[0.09, 0.026, 0.024]} position={[-0.057, 0.057, 0.117]} rotation-z={-0.65} color="#a7e4ff" />
          <Part size={[0.09, 0.026, 0.024]} position={[-0.057, 0.012, 0.117]} rotation-z={0.65} color="#a7e4ff" />
          <Part size={[0.07, 0.022, 0.024]} position={[0.058, 0.007, 0.117]} color="#a7e4ff" />
        </>
      )}
      {id === 'kodland' && (
        <>
          <Part size={[0.69, 0.32, 0.17]} color={accentColor} radius={0.09} />
          {[-1, 1].map((side) => (
            <Part key={side} size={[0.22, 0.32, 0.17]} position={[side * 0.25, -0.09, 0]}
              rotation-z={side * 0.23} color={accentColor} radius={0.08} />
          ))}
          <Part size={[0.19, 0.06, 0.05]} position={[-0.17, 0.02, 0.098]} color={GRAPHITE} />
          <Part size={[0.06, 0.19, 0.05]} position={[-0.17, 0.02, 0.098]} color={GRAPHITE} />
          <Cylinder radius={0.045} height={0.045} position={[0.14, 0.048, 0.098]} rotation-x={Math.PI / 2} color="#1e64c8" />
          <Cylinder radius={0.045} height={0.045} position={[0.23, -0.035, 0.098]} rotation-x={Math.PI / 2} color="#d92b2b" />
        </>
      )}
    </group>
  );
}

function MinifigFrontLight() {
  const light = useRef<PointLight>(null);
  const strength = useRef(usePortfolioStore.getState().theme === 'dark' ? 1 : 0);

  useFrame((_, delta) => {
    if (!light.current) return;
    const target = usePortfolioStore.getState().theme === 'dark' ? 1 : 0;
    const next = MathUtils.damp(strength.current, target, 10, delta);
    strength.current = Math.abs(next - target) < 0.001 ? target : next;
    light.current.intensity = 6.5 * strength.current;
  });

  return (
    <>
      <LegoLightFixture variant="flood" position={[1.92, 0, 1.56]} rotation-y={-0.75} scale={0.76} />
      <pointLight
        ref={light}
        position={[1.55, 2.05, 1.95]}
        color="#ff9438"
        intensity={0}
        decay={2}
        distance={8}
        castShadow={false}
      />
    </>
  );
}

export function TimelineScene(props: ThreeElements['group']) {
  return (
    <group {...props}>
      <group position-y={PLATE_HEIGHT * 2 + 0.02}>
        <RoundBaseplate outerRadius={3.05} upperRadius={2.65} studRadius={2.4}
          spinSpeed={0} lowerColor="#687483" />
        <Desk />
        <ContactPlacard />
        {[-1, 0, 1].map((x) => (
          <LegoLightFixture key={x} variant="stud" position={[x, 0, Math.sqrt(2.48 ** 2 - x ** 2)]} />
        ))}
        <MinifigFrontLight />
        <ProceduralBrick width={1} depth={1} height={0.16} flatTop color="#1e64c8" position={[1.1, 0, 0.8]} />
        <ProceduralMinifig pose="waving" position={[1.1, 0.16, 0.8]} rotation-y={0.24} />
        {EXPERIENCES.map((experience) => {
          const position = EMBLEM_POSITIONS[experience.id];
          return position && <JourneyEmblem key={experience.id} experience={experience} position={position} />;
        })}
      </group>
    </group>
  );
}
