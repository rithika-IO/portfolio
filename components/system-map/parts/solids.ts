import * as THREE from "three";
import { offsetPath, type createMetal, type Spot, type Vector } from "@/lib/dots/metal";

type Metal = ReturnType<typeof createMetal>;
type Band = Parameters<Metal["band"]>[0];

const TURN = Math.PI * 2;
/** Where a tooth starts to rise, and where it is at its top, as 0..1 of it. */
const TOOTH_SHAPE = [
  [0.194, 1],
  [0.35, 0],
  [0.65, 0],
  [0.806, 1],
] as const;

/** The outline of a ring, with the same teeth that createMetal gives it. */
function outline({ outer, teeth = 0, tooth = 0 }: Band) {
  const points: THREE.Vector2[] = [];
  const add = (angle: number, radius: number) =>
    points.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
  if (!teeth) {
    const steps = Math.max(24, Math.round(outer * 30));
    for (let i = 0; i < steps; i++) add((i / steps) * TURN, outer);
    return points;
  }
  for (let i = 0; i < teeth; i++) {
    for (const [at, height] of TOOTH_SHAPE) {
      add(((i + at) / teeth) * TURN, outer + tooth * height);
    }
  }
  return points;
}

/**
 * Builds the solid metal below the dots of createMetal, from the same shapes.
 * All of it becomes one geometry, which remembers the part of every corner.
 */
export function createSolids() {
  const positions: number[] = [];
  const normals: number[] = [];
  const parts: number[] = [];

  const add = (part: number, shape: THREE.BufferGeometry, [x, y, z]: Vector) => {
    const flat = shape.index ? shape.toNonIndexed() : shape;
    flat.translate(x, y, z);
    const { position, normal } = flat.attributes;
    for (const value of position.array) positions.push(value);
    for (const value of normal.array) normals.push(value);
    for (let i = 0; i < position.count; i++) parts.push(part);
    shape.dispose();
    flat.dispose();
  };

  return {
    band(ring: Band) {
      const { part, inner, depth, z = 0, middle = [0, 0] } = ring;
      const shape = new THREE.Shape(outline(ring));
      const steps = Math.max(24, Math.round(inner * 30));
      const hole = Array.from({ length: steps }, (_, i) => {
        const angle = (i / steps) * TURN;
        return new THREE.Vector2(Math.cos(angle) * inner, Math.sin(angle) * inner);
      });
      shape.holes.push(new THREE.Path(hole));
      const body = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      add(part, body, [middle[0], middle[1], z - depth / 2]);
    },
    box(part: number, [x, y, z]: Vector, [width, height, depth]: Vector) {
      add(part, new THREE.BoxGeometry(width, height, depth), [
        x + width / 2,
        y + height / 2,
        z + depth / 2,
      ]);
    },
    column(part: number, [x, y, z]: Vector, radius: number, height: number) {
      const body = new THREE.CylinderGeometry(radius, radius, height, 20);
      add(part, body, [x, y + height / 2, z]);
    },
    strip(part: number, path: readonly Spot[], width: number, height: number, closed = false) {
      const left = offsetPath(path, -width / 2, closed);
      const right = offsetPath(path, width / 2, closed);
      /** A flat piece, given by its corners in order, seen from the front. */
      const quad = (corners: readonly Vector[], normal: Vector) => {
        for (const corner of [0, 1, 2, 0, 2, 3]) {
          positions.push(...corners[corner]);
          normals.push(...normal);
          parts.push(part);
        }
      };
      const at = ([x, z]: Spot, y: number): Vector => [x, y, z];
      for (let i = 0; i < path.length - (closed ? 0 : 1); i++) {
        const j = (i + 1) % path.length;
        const x = path[j][0] - path[i][0];
        const z = path[j][1] - path[i][1];
        const length = Math.hypot(x, z);
        if (length === 0) continue;
        const [a, b, c, d] = [left[i], left[j], right[j], right[i]];
        quad([at(d, height), at(c, height), at(b, height), at(a, height)], [0, 1, 0]);
        quad([at(d, 0), at(c, 0), at(c, height), at(d, height)], [-z / length, 0, x / length]);
        quad([at(b, 0), at(a, 0), at(a, height), at(b, height)], [z / length, 0, -x / length]);
        const ends: readonly [boolean, Spot, Spot, number][] = [
          [i === 0 && !closed, a, d, -1],
          [j === path.length - 1 && !closed, c, b, 1],
        ];
        for (const [isEnd, from, to, way] of ends) {
          if (!isEnd) continue;
          quad(
            [at(from, 0), at(to, 0), at(to, height), at(from, height)],
            [(x / length) * way, 0, (z / length) * way],
          );
        }
      }
    },
    finish() {
      const geometry = new THREE.BufferGeometry();
      const set = (name: string, values: number[], size: number) =>
        geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
      set("position", positions, 3);
      set("normal", normals, 3);
      set("part", parts, 1);
      return geometry;
    },
  };
}
