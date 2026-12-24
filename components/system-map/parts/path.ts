import * as THREE from "three";

export type Point = readonly [x: number, y: number, z: number];

const PIPE_WIDTH = 0.13;
const STEP = 0.05;
const DASH_PERIOD = 0.55;
const DASH_LENGTH = 0.32;

function segmentLength(a: Point, b: Point) {
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
}

export function pathLength(points: readonly Point[]) {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += segmentLength(points[i - 1], points[i]);
  }
  return length;
}

/** Writes the point at `distance` along the path into `out`. */
export function pointAt(
  points: readonly Point[],
  distance: number,
  out: THREE.Vector3,
) {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const length = segmentLength(a, b);
    if (left <= length || i === points.length - 1) {
      const t = length > 0 ? Math.min(left / length, 1) : 1;
      out.set(
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      );
      return;
    }
    left -= length;
  }
}

/**
 * A flat ribbon cut into short quads in path order, so a growing draw range
 * draws the pipe from start to end. Vertical steps (off a plate) are skipped.
 */
export function createPipeGeometry(points: readonly Point[], dashed: boolean) {
  const positions: number[] = [];
  const half = PIPE_WIDTH / 2;
  let travelled = 0;

  for (let i = 1; i < points.length; i++) {
    const [ax, ay, az] = points[i - 1];
    const [bx, , bz] = points[i];
    const length = Math.hypot(bx - ax, bz - az);
    if (length === 0) continue;

    const dx = (bx - ax) / length;
    const dz = (bz - az) / length;
    const steps = Math.ceil(length / STEP);
    const isLastSegment = i === points.length - 1;

    for (let step = 0; step < steps; step++) {
      const from = (step / steps) * length;
      let to = ((step + 1) / steps) * length;
      if (dashed && (travelled + from) % DASH_PERIOD > DASH_LENGTH) continue;
      // Fill the outside corner where the next segment turns.
      if (step === steps - 1 && !isLastSegment) to += half;

      const x1 = ax + dx * from;
      const z1 = az + dz * from;
      const x2 = ax + dx * to;
      const z2 = az + dz * to;
      const sx = -dz * half;
      const sz = dx * half;
      positions.push(
        x1 + sx, ay, z1 + sz,
        x1 - sx, ay, z1 - sz,
        x2 + sx, ay, z2 + sz,
        x2 + sx, ay, z2 + sz,
        x1 - sx, ay, z1 - sz,
        x2 - sx, ay, z2 - sz,
      );
    }
    travelled += length;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  return geometry;
}
