import { createMetal, offsetPath, type Spot } from "@/lib/dots/metal";
import { createDotGeometry } from "./dotMaterial";
import type { Point } from "./path";
import { createSolids } from "./solids";

/** The part that never moves. The other parts of a machine start at 1. */
export const FIXED = 0;

/** Space between something and the metal around it, and how wide that is. */
const TRAY_GAP = 0.1;
const TRAY_WIDTH = 0.18;
/** The rails on both sides of a pipe. */
const RAIL = { distance: 0.24, width: 0.1, height: 0.14 };

interface TrayOptions {
  height?: number;
  width?: number;
  /** Height of the posts on the corners. 0 for none. */
  posts?: number;
}

/**
 * Tools to build a machine out of solid metal, with dots on it that catch the
 * light. Density says how close the dots are: see createMetal.
 */
export function createMachineBuilder(density: number) {
  const metal = createMetal({ density });
  const solids = createSolids();
  const { marks, line } = metal;

  const band: typeof metal.band = (ring) => {
    metal.band(ring);
    solids.band(ring);
  };
  const box: typeof metal.box = (part, corner, size, light) => {
    metal.box(part, corner, size, light);
    solids.box(part, corner, size);
  };
  const column: typeof metal.column = (part, foot, radius, height, light) => {
    metal.column(part, foot, radius, height, light);
    solids.column(part, foot, radius, height);
  };
  const strip: typeof metal.strip = (part, path, width, height, options) => {
    metal.strip(part, path, width, height, options);
    solids.strip(part, path, width, height, options?.closed);
  };

  return {
    marks,
    line,
    band,
    box,
    column,
    strip,
    /** A column with a wide foot and a wide head. */
    pillar([x, z]: Spot, radius: number, height: number) {
      column(FIXED, [x, 0, z], radius, height);
      column(FIXED, [x, 0, z], radius * 1.6, 0.16);
      column(FIXED, [x, height, z], radius * 1.45, 0.16, 1.2);
    },
    /** A low frame around something on the floor, such as a block. */
    tray(
      [x, z]: Spot,
      [width, depth]: readonly [number, number],
      { height = 0.18, width: wall = TRAY_WIDTH, posts = 0 }: TrayOptions = {},
    ) {
      const halfX = width / 2 + TRAY_GAP + wall / 2;
      const halfZ = depth / 2 + TRAY_GAP + wall / 2;
      const corners: readonly Spot[] = [
        [x - halfX, z - halfZ],
        [x + halfX, z - halfZ],
        [x + halfX, z + halfZ],
        [x - halfX, z + halfZ],
      ];
      strip(FIXED, corners, wall, height, { closed: true });
      if (posts === 0) return;
      for (const [cornerX, cornerZ] of corners) {
        column(FIXED, [cornerX, 0, cornerZ], wall * 0.62, posts);
        column(FIXED, [cornerX, posts, cornerZ], wall * 0.85, 0.1, 1.2);
      }
    },
    /** Rails on both sides of a pipe. Sides leaves one out where pipes meet. */
    channel(points: readonly Point[], sides: readonly number[] = [-1, 1]) {
      const path = points.map(([x, , z]): Spot => [x, z]);
      for (const side of sides) {
        const rail = offsetPath(path, side * RAIL.distance);
        strip(FIXED, rail, RAIL.width, RAIL.height);
      }
    },
    finish() {
      return { dots: createDotGeometry(metal.finish()), solid: solids.finish() };
    },
  };
}

export type MachineModel = ReturnType<
  ReturnType<typeof createMachineBuilder>["finish"]
>;
