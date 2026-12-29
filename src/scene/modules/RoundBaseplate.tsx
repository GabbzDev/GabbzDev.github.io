import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { BoxGeometry, Color, LatheGeometry, Matrix4, Object3D, Vector2 } from 'three';
import type { Group, InstancedMesh } from 'three';
import { createMaterial } from '../kit/Build';
import { C } from '../kit/palette';
import { PLATE, studGeometry, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { usePortfolioStore } from '../../store/usePortfolioStore';

const TIER = 4 * PLATE;
const ACCENTS = [C.red, C.yellow, C.blue, C.green];
const defaultAccent = (_: number, index: number) => (index % 6 ? C.lightGray : ACCENTS[(index / 6) % ACCENTS.length]);

function tierGeometry(radius: number, bottom: number, top: number, chamfer = 0.03) {
  return new LatheGeometry([
    new Vector2(0, bottom),
    new Vector2(radius - chamfer, bottom),
    new Vector2(radius, bottom + chamfer),
    new Vector2(radius, top - chamfer),
    new Vector2(radius - chamfer, top),
    new Vector2(0, top),
  ], 96);
}

/** A circle of separate tiles with real gaps between them. */
function layRing(mesh: InstancedMesh, count: number, radius: number, y: number, color?: (index: number) => string) {
  const dummy = new Object3D();
  const tint = new Color();
  const length = (Math.PI * 2 * radius) / count - 0.018;
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.y = -angle + Math.PI / 2;
    dummy.scale.set(length, 1, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (color) mesh.setColorAt(index, tint.set(color(index)));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}

interface RoundBaseplateProps {
  /** Radius of the lower (dark) tier. */
  outerRadius: number;
  /** Radius of the upper (light) tier. */
  upperRadius: number;
  /** Studs are generated while they stay inside this radius. */
  studRadius: number;
  /** Accent ring colour by angle (radians, 0 = +x, a quarter turn = +z); defaults to spaced primaries. */
  accentAt?: (angle: number, index: number) => string;
  /** Inlaid ring of tiles in the studded field. */
  withInlay?: boolean;
  /** Click the accent ring round and back every time the selected project changes. */
  notchOnSelect?: boolean;
  upperColor?: string;
  lowerColor?: string;
}

/** Stepped circular base: studded field, inlaid tile ring and an indexed accent ring. */
export function RoundBaseplate({
  outerRadius, upperRadius, studRadius, notchOnSelect = false, accentAt, withInlay = true,
  upperColor = '#c3c8cf', lowerColor = C.darkGray,
}: RoundBaseplateProps) {
  const studs = useRef<InstancedMesh>(null);
  const inlay = useRef<InstancedMesh>(null);
  const lip = useRef<InstancedMesh>(null);
  const accents = useRef<InstancedMesh>(null);
  const curb = useRef<InstancedMesh>(null);
  const ring = useRef<Group>(null);
  const turn = useRef(spring()).current;
  const notch = useRef({ selected: null as string | null }).current;

  const inlayRadius = studRadius - 0.5;
  const ringRadius = (upperRadius + outerRadius) / 2;
  const ringWidth = outerRadius - upperRadius - 0.14;
  // Multiple of 24, so quarters and the default colour rhythm close without a seam.
  const accentCount = Math.round((Math.PI * 2 * ringRadius) / 0.5 / 24) * 24;
  const inlayCount = Math.round((Math.PI * 2 * inlayRadius) / 0.42);
  const lipCount = Math.round((Math.PI * 2 * upperRadius) / 0.6);

  const points = useMemo(() => {
    const limit = Math.ceil(studRadius / U);
    const found: [number, number][] = [];
    for (let x = -limit; x < limit; x++) {
      for (let z = -limit; z < limit; z++) {
        const px = (x + 0.5) * U;
        const pz = (z + 0.5) * U;
        const distance = Math.hypot(px, pz);
        if (distance <= studRadius && (!withInlay || Math.abs(distance - inlayRadius) > 0.27)) found.push([px, pz]);
      }
    }
    return found;
  }, [inlayRadius, studRadius, withInlay]);

  const assets = useMemo(() => ({
    upper: tierGeometry(upperRadius, -TIER, 0),
    lower: tierGeometry(outerRadius, -TIER * 2, -TIER),
    inlayTile: new BoxGeometry(1, 0.03, 0.4),
    lipTile: new BoxGeometry(1, 0.05, 0.14),
    accentTile: new BoxGeometry(1, 0.08, ringWidth),
    curbBrick: new BoxGeometry(1, TIER - 0.09, 0.05),
    deck: createMaterial(upperColor, 'abs'),
    plinth: createMaterial(lowerColor, 'abs'),
    inlayMaterial: createMaterial('#ffffff', 'abs'),
    lipMaterial: createMaterial(C.gunmetal, 'abs'),
    accentMaterial: createMaterial('#ffffff', 'abs'),
    curbMaterial: createMaterial('#ffffff', 'abs'),
  }), [lowerColor, outerRadius, ringWidth, upperColor, upperRadius]);

  useEffect(() => () => Object.values(assets).forEach((asset) => asset.dispose()), [assets]);

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const mesh = studs.current;
    if (mesh) {
      points.forEach(([x, z], index) => mesh.setMatrixAt(index, matrix.makeTranslation(x, 0, z)));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    if (inlay.current) {
      layRing(inlay.current, inlayCount, inlayRadius, -0.003,
        (index) => (index % (inlayCount / 4 | 0) === 0 ? C.yellow : index % 2 ? '#dfe3e8' : '#d2d7de'));
    }
    if (lip.current) layRing(lip.current, lipCount, upperRadius - 0.1, 0.025);
    if (accents.current) {
      layRing(accents.current, accentCount, ringRadius, 0.04,
        (index) => (accentAt ?? defaultAccent)((index / accentCount) * Math.PI * 2, index));
    }
    // Upright bricks around the plinth: the outline reads as built, not turned on a lathe.
    if (curb.current) {
      layRing(curb.current, accentCount, outerRadius, -TIER * 1.5, (index) => (index % 2 ? C.gunmetal : lowerColor));
    }
  }, [accentAt, accentCount, inlayCount, inlayRadius, lipCount, lowerColor, outerRadius, points, ringRadius, upperRadius]);

  useMotionFrame((_, delta, reduced) => {
    if (!notchOnSelect || !ring.current || reduced) return;
    const selected = usePortfolioStore.getState().selectedProjectId;
    if (selected !== notch.selected) {
      notch.selected = selected;
      turn.velocity += 1.5;
    }
    stepSpring(turn, 0, delta, 120, 12);
    ring.current.rotation.y = turn.value;
  });

  return (
    <group>
      <mesh geometry={assets.lower} material={assets.plinth} castShadow receiveShadow />
      <mesh geometry={assets.upper} material={assets.deck} castShadow receiveShadow />
      <instancedMesh ref={studs} args={[studGeometry(), assets.deck, points.length]} receiveShadow />
      {withInlay && <instancedMesh ref={inlay} args={[assets.inlayTile, assets.inlayMaterial, inlayCount]} receiveShadow />}
      <instancedMesh ref={lip} args={[assets.lipTile, assets.lipMaterial, lipCount]} receiveShadow />
      <instancedMesh ref={curb} args={[assets.curbBrick, assets.curbMaterial, accentCount]} castShadow receiveShadow />
      <group ref={ring} position-y={-TIER}>
        <instancedMesh ref={accents} args={[assets.accentTile, assets.accentMaterial, accentCount]} castShadow receiveShadow />
      </group>
    </group>
  );
}
