import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeElements } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils } from 'three';
import type { Group, PointLight } from 'three';
import { EXPERIENCES } from '../../data/experience';
import type { ExperienceItem } from '../../data/experience';
import { PROFILE } from '../../data/profile';
import type { Vec3Tuple } from '../../data/projects';
import { TRANSLATIONS } from '../../i18n/translations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { AssemblyContext, Build, Snap } from '../kit/Build';
import { Nudge } from '../kit/Nudge';
import { C } from '../kit/palette';
import { moc, PLATE } from '../kit/pieces';
import { spring, stepSpring, useAssemblyTime, useMotionFrame } from '../motion/motion';
import { createGreetingTexture, createPlacardTexture } from '../modules/moduleTextures';
import { RoundBaseplate } from '../modules/RoundBaseplate';
import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { ProceduralMinifig } from '../primitives/ProceduralMinifig';

export const FAREWELL_FRAME = { center: [0, 1.42, 0] as Vec3Tuple, radius: 3.72 };

/** Writing desk in studs; the top surface sits at 14 plates. */
const DESK = moc((m) => {
  for (const x of [-5.6, 3.6]) {
    m.step(1).box(x, 0, -3.2, 2, 1, 6.4, C.black, { studs: false });
    m.step(2).box(x + 0.4, 1, -2.2, 1.2, 5, 4, C.darkBlue, { studs: false });
    m.step(3).box(x + 0.4, 6, -2.2, 1.2, 5, 4, C.darkBlue, { studs: false });
  }
  m.step(3).box(-4, 6, -2.4, 7.6, 4, 0.6, C.gunmetal, { studs: false });
  m.step(4).box(-5.7, 11, -3.3, 11.4, 2, 6.6, C.gunmetal, { studs: false });
  m.step(5);
  for (let x = -5.7; x < 5.5; x += 3.8) m.tile(x, 13, -3.3, 3.8, 5.6, C.white);
  m.tile(-5.7, 13, 2.3, 11.4, 1, C.yellow);
  // Monitor shell.
  m.step(6).box(-2.6, 14, -2.5, 3, 0.8, 2, C.black, { studs: false }).box(-1.5, 14.8, -2, 0.8, 4, 0.6, C.gunmetal, { studs: false });
  m.step(7).box(-4.8, 17, -1.6, 7.6, 11.6, 0.6, C.black, { studs: false }).tile(-4.8, 28.6, -1.6, 7.6, 0.7, C.gunmetal);
  // Keyboard, mouse and mug.
  m.step(8).box(-3.8, 14, 0.5, 4.8, 0.5, 1.6, C.gunmetal, { studs: false });
  for (let col = 0; col < 11; col++) {
    for (let row = 0; row < 3; row++) m.tile(-3.7 + col * 0.42, 14.5, 0.62 + row * 0.48, 0.34, 0.38, C.lightGray, {}, 0.5);
  }
  m.box(1.6, 14, 0.9, 0.8, 1, 1.2, C.darkGray, { studs: false });
  m.step(9).round(3, 14, 0.5, 1.7, 3.6, C.yellow, { studs: false }).round(3.2, 17.6, 0.7, 1.3, 0.2, C.brown, { studs: false });
  m.ring(4.9, 16, 1.35, 0.9, C.yellow, { radius: 0.024 });
});

const STAND = moc((m) => {
  m.box(-4, 0, -1.6, 8, 1, 3.2, C.gunmetal);
  m.step(1).box(-2.4, 1, -1, 1, 4, 1, C.black, { studs: false }).box(1.4, 1, -1, 1, 4, 1, C.black, { studs: false });
});

const FRAME = moc((m) => {
  m.step(2).box(-5.7, -8, -0.5, 11.4, 16, 0.5, C.gunmetal, { studs: false });
  m.step(3).box(-5.8, -9, -0.3, 11.6, 1.2, 0.8, C.black, { studs: false }).box(-5.8, 7.8, -0.3, 11.6, 1.2, 0.8, C.black);
  m.box(-5.8, -7.8, -0.3, 0.4, 15.6, 0.8, C.black, { studs: false }).box(5.4, -7.8, -0.3, 0.4, 15.6, 0.8, C.black, { studs: false });
});

function Desk() {
  const greeting = useMemo(() => createGreetingTexture(PROFILE.brand), []);
  useEffect(() => () => greeting.dispose(), [greeting]);

  return (
    <group position={[-0.68, 0, -0.45]} rotation-y={0.16}>
      <Build pieces={DESK} />
      <Snap step={8} position={[-1 * 0.2, 22.8 * PLATE, -0.195]} drop={0.3}>
        <mesh>
          <planeGeometry args={[1.38, 1.38 * 9 / 16]} />
          <meshBasicMaterial map={greeting} toneMapped={false} />
        </mesh>
      </Snap>
      <Snap step={10}>
        <LegoLightFixture variant="desk" position={[0.92, 14 * PLATE, -0.46]} scale={0.6} rotation-y={-1.55} power={8} />
      </Snap>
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
      <Build pieces={STAND} />
      <group position-y={0.71} rotation-x={-0.4}>
        <Build pieces={FRAME} />
        <Snap step={4} position={[0, 0, 0.012]} drop={0.3}>
          <mesh>
            <planeGeometry args={[2.1, 2.1 * 9 / 16]} />
            <meshBasicMaterial map={contact} toneMapped={false} />
          </mesh>
        </Snap>
      </group>
    </group>
  );
}

const EMBLEM_POSITIONS: Record<string, Vec3Tuple> = {
  'undb-software-house': [-2.23, 2.19, -0.87],
  lasete: [0.65, 2.43, -1.64],
  kodland: [2.03, 1.63, -0.51],
};

/** Display column that carries an emblem; `top` is in plates. */
function buildPedestal(top: number, accent: string) {
  return moc((m) => {
    m.box(-2, 0, -2, 4, 1, 4, C.gunmetal);
    m.step(1).round(-1, 1, -1, 2, 3, C.darkGray);
    const segments = Math.floor((top - 6) / 3);
    for (let index = 0; index < segments; index++) {
      m.step(2 + Math.floor(index / 2)).round(-0.5, 4 + index * 3, -0.5, 1, 3, index % 2 ? C.pearl : C.lightGray, { studs: false });
    }
    m.step(6).round(-0.3, 4 + segments * 3, -0.3, 0.6, top - 4 - segments * 3, C.black, { studs: false });
    m.step(7).tile(-1.2, top - 0.8, -1, 2.4, 2, accent, {}, 0.8);
  });
}

function buildEmblem({ id, accentColor }: ExperienceItem) {
  return moc((m) => {
    if (id === 'undb-software-house') {
      // VR headset: shell, recessed visor, lenses and head strap.
      m.step(8).box(-2, -2, -0.8, 4, 4, 1.4, accentColor, { studs: false });
      m.step(9).box(-1.8, -1.5, 0.6, 3.6, 3, 0.35, C.black, { studs: false }).curve(-2, 2, -0.8, 4, 1.2, 1.6, accentColor, 'front');
      m.step(10).disc(-0.85, 0, 1.05, 1.1, 0.25, C.transBlue, { finish: 'trans' }).disc(0.85, 0, 1.05, 1.1, 0.25, C.transBlue, { finish: 'trans' });
      m.box(-2.5, -0.8, -1.4, 0.5, 1.8, 1.6, C.gunmetal, { studs: false }).box(2, -0.8, -1.4, 0.5, 1.8, 1.6, C.gunmetal, { studs: false });
      m.box(-2.5, -0.5, -1.8, 5, 1.2, 0.45, C.black, { studs: false });
    } else if (id === 'lasete') {
      // Security shield built from stepped rows with a padlock.
      m.step(8).box(-2, 0, -0.5, 4, 4, 1, accentColor).box(-1.5, -2, -0.5, 3, 2, 1, accentColor, { studs: false });
      m.box(-0.8, -3.5, -0.5, 1.6, 1.5, 1, accentColor, { studs: false });
      m.step(9).box(-1.4, -1.5, 0.5, 2.8, 4.8, 0.25, C.darkBlue, { studs: false });
      m.step(10).box(-0.75, -0.8, 0.75, 1.5, 2, 0.4, C.gold, { studs: false, finish: 'metal' }).ring(0, 1.6, 0.95, 1, C.lightGray, { finish: 'chrome', radius: 0.024 });
      m.disc(0, 0.2, 1.2, 0.4, 0.15, C.black);
    } else {
      // Game controller: grips, d-pad and face buttons.
      m.step(8).box(-2.4, -1, -0.6, 4.8, 3, 1.2, accentColor, { studs: false });
      m.box(-2.9, -2.6, -0.6, 1.6, 3.4, 1.2, accentColor, { studs: false }).box(1.3, -2.6, -0.6, 1.6, 3.4, 1.2, accentColor, { studs: false });
      m.step(9).curve(-2.6, 2, -0.6, 1.8, 0.8, 1.2, C.gunmetal, 'front').curve(0.8, 2, -0.6, 1.8, 0.8, 1.2, C.gunmetal, 'front');
      m.step(10).box(-1.85, 0, 0.6, 1.3, 0.9, 0.3, C.black, { studs: false }).box(-1.45, -1, 0.6, 0.5, 2.9, 0.3, C.black, { studs: false });
      for (const [x, y, color] of [[1.2, 1.4, C.yellow], [1.2, -0.4, C.green], [0.75, 0.5, C.blue], [1.65, 0.5, C.red]] as const) {
        m.disc(x, y, 0.75, 0.45, 0.3, color);
      }
    }
  });
}

function JourneyEmblem({ experience, position }: { experience: ExperienceItem; position: Vec3Tuple }) {
  const emblem = useRef<Group>(null);
  const turn = useRef(spring()).current;
  const state = useRef({ goal: 0 }).current;
  const top = Math.round((position[1] - 0.42) / PLATE);
  const pedestal = useMemo(() => buildPedestal(top, experience.accentColor), [experience.accentColor, top]);
  const pieces = useMemo(() => buildEmblem(experience), [experience]);

  useMotionFrame((_, delta, reduced) => {
    if (!emblem.current || reduced) return;
    stepSpring(turn, state.goal, delta, 70, 10);
    emblem.current.rotation.y = 0.16 + turn.value;
  });

  return (
    <group position={[position[0], 0, position[2]]}>
      <Build pieces={pedestal} />
      {/* Hovering spins the emblem once on its stud. */}
      <group
        ref={emblem}
        position-y={position[1]}
        rotation-y={0.16}
        onPointerOver={(event) => {
          event.stopPropagation();
          if (Math.abs(state.goal - turn.value) < 0.05) state.goal += Math.PI * 2;
        }}
      >
        <Build pieces={pieces} drop={0.6} />
      </group>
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

const PODIUM = moc((m) => {
  m.step(1).box(-2.5, 0, -2, 5, 1, 4, C.blue, { studs: false });
  m.tile(-2.5, 1, -2, 5, 1, C.blue).box(-2.5, 1, -1, 5, 1, 2, C.blue).tile(-2.5, 1, 1, 5, 1, C.white);
});

export function TimelineScene(props: ThreeElements['group']) {
  const clock = useAssemblyTime(4);
  const assembly = useMemo(() => ({ clock, delay: 0.1 }), [clock]);

  return (
    <group {...props}>
      <group position-y={PLATE * 8 + 0.02}>
        <RoundBaseplate outerRadius={3.05} upperRadius={2.65} studRadius={2.4} lowerColor="#687483" />
        <AssemblyContext.Provider value={assembly}>
          <Desk />
          <ContactPlacard />
          {[-1, 0, 1].map((x) => (
            <LegoLightFixture key={x} variant="stud" position={[x, 0, Math.sqrt(2.48 ** 2 - x ** 2)]} />
          ))}
          <MinifigFrontLight />
          <group position={[1.1, 0, 0.8]}>
            <Build pieces={PODIUM} />
            <Snap step={5} drop={1.2}>
              <Nudge strength={0.6}>
                <ProceduralMinifig pose="waving" position-y={2 * PLATE} rotation-y={0.24} />
              </Nudge>
            </Snap>
          </group>
          {EXPERIENCES.map((experience) => {
            const position = EMBLEM_POSITIONS[experience.id];
            return position && <JourneyEmblem key={experience.id} experience={experience} position={position} />;
          })}
        </AssemblyContext.Provider>
      </group>
    </group>
  );
}
