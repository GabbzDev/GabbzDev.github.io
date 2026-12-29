import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Path,
  Quaternion, Shape, SphereGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** One stud scale for every build in the portfolio (real brick ratios: 1 : 1.2 : 0.4). */
export const U = 0.2;
export const PLATE = U * 0.4;
export const BRICK = PLATE * 3;
/** Plates in one stud pitch: the ratio that lets Technic parts line up with bricks (2 studs = 5 plates). */
export const STUD_PLATES = U / PLATE;
const GAP = 0.008;
const BEVEL = 0.008;

export type Finish = 'abs' | 'metal' | 'chrome' | 'rubber' | 'trans' | 'glow';
export type Shape3 = 'box' | 'tile' | 'slope' | 'curve' | 'grille' | 'round' | 'cone' | 'dome' | 'bar' | 'ring' | 'disc' | 'beam';
/** Side on which a slope/curve reaches its low edge, SNOT studs are exposed or Technic holes open. */
export type Side = 'front' | 'back' | 'left' | 'right';

export interface Piece {
  shape: Shape3;
  /** Minimum corner: x/z in studs, y in plates. For bars, the start point. */
  at: [number, number, number];
  /** Width (studs), height (plates), depth (studs). For bars, the end point. */
  size: [number, number, number];
  color: string;
  finish: Finish;
  /** Assembly layer: lower numbers click in first. */
  step: number;
  studs: boolean;
  side: Side;
  /** Side-facing studs (SNOT). */
  snot?: Side;
  radius?: number;
  /** Plate height this piece explodes with (keeps a sub-assembly such as a vault or rack unit rigid). */
  anchorY?: number;
}

type Options = Partial<Pick<Piece, 'finish' | 'studs' | 'side' | 'snot' | 'radius'>>;
type Triple = [number, number, number];

/** Collects pieces for one model. `step()` sets the layer of everything added afterwards. */
export class Moc {
  readonly pieces: Piece[] = [];
  private layer = 0;
  private anchor: number | undefined;

  step(layer: number) {
    this.layer = layer;
    return this;
  }

  /** Everything added afterwards explodes as one rigid group at this plate height (null to release). */
  hold(y: number | null) {
    this.anchor = y ?? undefined;
    return this;
  }

  private add(shape: Shape3, at: Triple, size: Triple, color: string, studs: boolean, options: Options = {}) {
    this.pieces.push({
      shape, at, size, color, step: this.layer, studs, finish: 'abs', side: 'front', anchorY: this.anchor, ...options,
    });
    return this;
  }

  /** Brick (3 plates tall) or any stack height, with studs. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, options?: Options) {
    return this.add('box', [x, y, z], [w, h, d], color, true, options);
  }

  /** Smooth-topped plate. */
  tile(x: number, y: number, z: number, w: number, d: number, color: string, options?: Options, h = 1) {
    return this.add('tile', [x, y, z], [w, h, d], color, false, options);
  }

  slope(x: number, y: number, z: number, w: number, h: number, d: number, color: string, side: Side, options?: Options) {
    return this.add('slope', [x, y, z], [w, h, d], color, false, { side, ...options });
  }

  curve(x: number, y: number, z: number, w: number, h: number, d: number, color: string, side: Side, options?: Options) {
    return this.add('curve', [x, y, z], [w, h, d], color, false, { side, ...options });
  }

  grille(x: number, y: number, z: number, w: number, d: number, color: string, options?: Options) {
    return this.add('grille', [x, y, z], [w, 1, d], color, false, options);
  }

  round(x: number, y: number, z: number, diameter: number, h: number, color: string, options?: Options) {
    return this.add('round', [x, y, z], [diameter, h, diameter], color, true, options);
  }

  cone(x: number, y: number, z: number, diameter: number, h: number, color: string, options?: Options) {
    return this.add('cone', [x, y, z], [diameter, h, diameter], color, true, options);
  }

  dome(x: number, y: number, z: number, diameter: number, h: number, color: string, options?: Options) {
    return this.add('dome', [x, y, z], [diameter, h, diameter], color, false, options);
  }

  /** Round tile facing +z (dials, lenses, port covers). Centre in grid units, thickness in studs. */
  disc(x: number, y: number, z: number, diameter: number, thickness: number, color: string, options?: Options) {
    return this.add('disc', [x, y, z], [diameter, 0, thickness], color, false, options);
  }

  /** Bar / hose / lattice brace between two points given in grid units. */
  bar(from: Triple, to: Triple, color: string, options?: Options) {
    return this.add('bar', from, to, color, false, options);
  }

  /**
   * Technic liftarm, one stud thick, with a through-hole every stud. `length` is in studs (one stud = 2.5 plates).
   * `along` is the long axis and `holes` the side the holes open to ('front' = through z, 'right' = through x).
   */
  beam(x: number, y: number, z: number, length: number, along: 'x' | 'y' | 'z', color: string, holes: 'front' | 'right' = 'front', options?: Options) {
    const size: Triple = [along === 'x' ? length : 1, (along === 'y' ? length : 1) * STUD_PLATES, along === 'z' ? length : 1];
    return this.add('beam', [x, y, z], size, color, false, { side: holes, ...options });
  }

  /** Flat ring facing +z (dial rims, lens bezels, hand wheels). Centre in grid units. */
  ring(x: number, y: number, z: number, diameter: number, color: string, options?: Options) {
    return this.add('ring', [x, y, z], [diameter, 0, diameter], color, false, options);
  }
}

/** Optional explode tuning: number of vertical bands and a multiplier for their rise. */
export type MocPieces = Piece[] & { bands?: number; liftScale?: number };

export function moc(build: (model: Moc) => void, options?: { bands?: number; liftScale?: number }): MocPieces {
  const model = new Moc();
  build(model);
  return Object.assign(model.pieces, options);
}

const cache = new Map<string, BufferGeometry>();

function cached(key: string, create: () => BufferGeometry) {
  let geometry = cache.get(key);
  if (!geometry) {
    const source = create();
    geometry = source.index ? source.toNonIndexed() : source;
    if (geometry !== source) source.dispose();
    geometry.clearGroups();
    cache.set(key, geometry);
  }
  return geometry;
}

const STUD_R = U * 0.3;
const STUD_H = U * 0.21;

export function studGeometry() {
  return cached('stud', () => new LatheGeometry([
    new Vector2(STUD_R, -0.004),
    new Vector2(STUD_R, STUD_H - 0.007),
    new Vector2(STUD_R - 0.007, STUD_H),
    new Vector2(0, STUD_H),
  ], 14));
}

function chamferBox(w: number, h: number, d: number) {
  return cached(`box|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`, () => (
    new RoundedBoxGeometry(w, h, d, 1, Math.min(BEVEL, w / 3, h / 3, d / 3))
  ));
}

/** Wedge or curved slope, centred, low edge towards +z. */
function slopeGeometry(w: number, h: number, d: number, curved: boolean) {
  return cached(`slope|${curved}|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`, () => {
    const lip = Math.min(0.022, h * 0.3);
    // Profile drawn in (z, y); extruded along x.
    const back = -d / 2;
    const front = d / 2;
    const shoulder = back + Math.min(d * 0.3, curved ? d * 0.15 : U - GAP);
    const shape = new Shape();
    shape.moveTo(back, -h / 2);
    shape.lineTo(front, -h / 2);
    shape.lineTo(front, -h / 2 + lip);
    if (curved) shape.quadraticCurveTo(front - d * 0.12, h / 2, shoulder, h / 2);
    else shape.lineTo(shoulder, h / 2);
    shape.lineTo(back, h / 2);
    shape.closePath();
    const geometry = new ExtrudeGeometry(shape, {
      depth: w - BEVEL, bevelEnabled: true, bevelSize: BEVEL / 2, bevelThickness: BEVEL / 2,
      bevelOffset: -BEVEL / 2, bevelSegments: 1, curveSegments: 8,
    });
    geometry.translate(0, 0, -(w - BEVEL) / 2);
    geometry.rotateY(-Math.PI / 2);
    return geometry;
  });
}

/** Liftarm centred on the origin: long axis along x, holes through z. */
function beamGeometry(length: number) {
  return cached(`beam|${length}`, () => {
    const radius = (U - GAP) / 2;
    const reach = ((length - 1) * U) / 2;
    const shape = new Shape();
    shape.absarc(reach, 0, radius - BEVEL / 2, -Math.PI / 2, Math.PI / 2, false);
    shape.absarc(-reach, 0, radius - BEVEL / 2, Math.PI / 2, (Math.PI * 3) / 2, false);
    shape.closePath();
    for (let index = 0; index < length; index++) {
      const hole = new Path();
      hole.absarc(index * U - reach, 0, U * 0.31, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    const depth = U - GAP - BEVEL;
    const geometry = new ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSize: BEVEL / 2, bevelThickness: BEVEL / 2, bevelSegments: 1, curveSegments: 6,
    });
    geometry.translate(0, 0, -depth / 2);
    return geometry;
  });
}

const SIDE_YAW: Record<Side, number> = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };

function placed(source: BufferGeometry, x: number, y: number, z: number, yaw = 0) {
  const geometry = source.clone();
  if (yaw) geometry.rotateY(yaw);
  geometry.translate(x, y, z);
  return geometry;
}

function insidePiece(piece: Piece, x: number, y: number, z: number) {
  if (piece.shape === 'bar' || piece.shape === 'ring' || piece.shape === 'disc' || piece.shape === 'beam' || piece.finish === 'trans') return false;
  const [px, py, pz] = piece.at;
  const [w, h, d] = piece.size;
  return x > px * U && x < (px + w) * U && y > py * PLATE && y < (py + h) * PLATE
    && z > pz * U && z < (pz + d) * U;
}

/** Studs under a neighbour of the same layer are skipped: they can never be seen. */
function exposed(piece: Piece, pieces: Piece[], x: number, y: number, z: number) {
  return !pieces.some((other) => (
    other !== piece && other.step === piece.step && insidePiece(other, x, y, z)
  ));
}

/** Geometries (in model space) that make up one piece. */
export function pieceGeometries(piece: Piece, pieces: Piece[]): BufferGeometry[] {
  const [x, y, z] = piece.at;
  const [w, h, d] = piece.size;
  const out: BufferGeometry[] = [];

  if (piece.shape === 'bar') {
    const from = new Vector3(x * U, y * PLATE, z * U);
    const direction = new Vector3(w * U, h * PLATE, d * U).sub(from);
    const length = direction.length();
    const radius = piece.radius ?? 0.016;
    const geometry = cached(`bar|${radius}|${length.toFixed(3)}`, () => new CylinderGeometry(radius, radius, length, 8)).clone();
    geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize()));
    const middle = from.addScaledVector(direction, 0.5);
    geometry.translate(middle.x, middle.y, middle.z);
    return [geometry];
  }

  if (piece.shape === 'ring') {
    const radius = (w * U) / 2;
    const tube = piece.radius ?? 0.018;
    const geometry = cached(`ring|${radius}|${tube}`, () => new LatheGeometry(
      Array.from({ length: 9 }, (_, index) => {
        const angle = (index / 8) * Math.PI * 2;
        return new Vector2(radius + Math.cos(angle) * tube, Math.sin(angle) * tube);
      }), 24,
    )).clone();
    geometry.rotateX(Math.PI / 2);
    geometry.translate(x * U, y * PLATE, z * U);
    return [geometry];
  }

  if (piece.shape === 'disc') {
    const radius = (w * U) / 2;
    const thickness = d * U;
    const geometry = cached(`disc|${radius.toFixed(3)}|${thickness.toFixed(3)}`, () => new LatheGeometry([
      new Vector2(0, -thickness / 2), new Vector2(radius, -thickness / 2),
      new Vector2(radius, thickness / 2 - BEVEL), new Vector2(radius - BEVEL, thickness / 2),
      new Vector2(0, thickness / 2),
    ], 24)).clone();
    geometry.rotateX(Math.PI / 2);
    geometry.translate(x * U, y * PLATE, z * U);
    return [geometry];
  }

  if (piece.shape === 'beam') {
    const upright = h / STUD_PLATES > Math.max(w, d);
    const geometry = beamGeometry(Math.round(Math.max(w, d, h / STUD_PLATES))).clone();
    if (upright) geometry.rotateZ(Math.PI / 2);
    if (piece.side === 'right' || piece.side === 'left') geometry.rotateY(Math.PI / 2);
    geometry.translate((x + w / 2) * U, (y + h / 2) * PLATE, (z + d / 2) * U);
    return [geometry];
  }

  const width = w * U - GAP;
  const height = h * PLATE - GAP * 0.6;
  const depth = d * U - GAP;
  const cx = (x + w / 2) * U;
  const cy = y * PLATE + height / 2;
  const cz = (z + d / 2) * U;
  const top = y * PLATE + height;

  switch (piece.shape) {
    case 'slope':
    case 'curve': {
      const sideways = piece.side === 'left' || piece.side === 'right';
      out.push(placed(
        slopeGeometry(sideways ? depth : width, height, sideways ? width : depth, piece.shape === 'curve'),
        cx, cy, cz, SIDE_YAW[piece.side],
      ));
      return out;
    }
    case 'round': {
      const radius = width / 2;
      out.push(placed(cached(`round|${radius.toFixed(3)}|${height.toFixed(3)}`, () => new LatheGeometry([
        new Vector2(0, -height / 2), new Vector2(radius - BEVEL, -height / 2), new Vector2(radius, -height / 2 + BEVEL),
        new Vector2(radius, height / 2 - BEVEL), new Vector2(radius - BEVEL, height / 2), new Vector2(0, height / 2),
      ], w > 4 ? 40 : 20)), cx, cy, cz));
      break;
    }
    case 'cone':
      out.push(placed(cached(`cone|${width.toFixed(3)}|${height.toFixed(3)}`, () => (
        new CylinderGeometry(Math.max(STUD_R, width * 0.3), width / 2, height, 20)
      )), cx, cy, cz));
      break;
    case 'dome': {
      const geometry = cached('dome', () => new SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)).clone();
      geometry.scale(width / 2, height, depth / 2);
      geometry.translate(cx, y * PLATE, cz);
      out.push(geometry);
      return out;
    }
    case 'grille': {
      const slats = Math.max(3, Math.round(d * 3));
      const along = depth / slats;
      out.push(placed(chamferBox(width, height * 0.45, depth), cx, y * PLATE + height * 0.225, cz));
      for (let index = 0; index < slats; index++) {
        out.push(placed(chamferBox(width, height * 0.6, along * 0.58), cx,
          y * PLATE + height * 0.7, z * U + GAP / 2 + along * (index + 0.5)));
      }
      return out;
    }
    case 'tile': {
      // Recessed foot: the shadow line every real tile has along its lower edge.
      const foot = Math.min(0.016, height * 0.25);
      out.push(placed(chamferBox(width, height - foot, depth), cx, y * PLATE + foot + (height - foot) / 2, cz));
      out.push(placed(chamferBox(width - 0.022, foot + 0.002, depth - 0.022), cx, y * PLATE + foot / 2, cz));
      return out;
    }
    default:
      out.push(placed(chamferBox(width, height, depth), cx, cy, cz));
  }

  if (piece.studs) {
    const round = piece.shape === 'round' || piece.shape === 'cone';
    const countX = round ? (w >= 2 ? 2 : 1) : Math.max(1, Math.floor(w));
    const countZ = round ? (w >= 2 ? 2 : 1) : Math.max(1, Math.floor(d));
    for (let i = 0; i < countX; i++) {
      for (let j = 0; j < countZ; j++) {
        const sx = cx + (i - (countX - 1) / 2) * U;
        const sz = cz + (j - (countZ - 1) / 2) * U;
        if (exposed(piece, pieces, sx, top + 0.02, sz)) out.push(placed(studGeometry(), sx, top, sz));
      }
    }
  }

  if (piece.snot) {
    const yaw = SIDE_YAW[piece.snot];
    const alongX = piece.snot === 'front' || piece.snot === 'back';
    const columns = Math.max(1, Math.floor(alongX ? w : d));
    const rows = Math.max(1, Math.floor((h * PLATE) / U));
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const geometry = studGeometry().clone();
        geometry.rotateX(Math.PI / 2);
        geometry.rotateY(yaw);
        const across = (i - (columns - 1) / 2) * U;
        const dirX = Math.round(Math.sin(yaw));
        const dirZ = Math.round(Math.cos(yaw));
        geometry.translate(
          alongX ? cx + across : cx + dirX * width / 2,
          cy + (j - (rows - 1) / 2) * U,
          alongX ? cz + dirZ * depth / 2 : cz + across,
        );
        out.push(geometry);
      }
    }
  }
  return out;
}

/** Planar UVs in model units so the ABS wear keeps one physical scale on every piece. */
function projectUvs(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  for (let index = 0; index < position.count; index++) {
    const nx = Math.abs(normal.getX(index));
    const ny = Math.abs(normal.getY(index));
    const nz = Math.abs(normal.getZ(index));
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    uv[index * 2] = nx > ny && nx > nz ? z : x;
    uv[index * 2 + 1] = ny >= nx && ny >= nz ? z : y;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
}

export function mergePieces(parts: BufferGeometry[]) {
  const merged = mergeGeometries(parts, false) ?? new BoxGeometry(0, 0, 0);
  parts.forEach((part) => part.dispose());
  projectUvs(merged);
  merged.computeBoundingSphere();
  return merged;
}

/** Vertical extent (plates) of a piece, used to slice a model into exploded bands. */
export function pieceSpan(piece: Piece): [number, number] {
  const [, y] = piece.at;
  const [, h] = piece.size;
  if (piece.shape === 'bar') return [Math.min(y, h), Math.max(y, h)];
  if (piece.shape === 'ring' || piece.shape === 'disc') return [y - piece.size[0] * 1.25, y + piece.size[0] * 1.25];
  return [y, y + h];
}
