import { createMetal, type Vector } from "@/lib/dots/metal";
import { createSolids } from "../parts/solids";
import { ANSWER_BARS, DIGIT, GLOBE, SLOPE } from "./axonLayout";
import { ANSWERS } from "./axonNetwork";

/** Parts that move in their own way. Each one has a pose in parts/Machine. */
export const PART = {
  fixed: 0,
  /** The large gear wheel in the floor around everything. */
  floorWheel: 1,
  /** The frame that the globe of neurons hangs in, and its two rings. */
  frame: 2,
  outerRing: 3,
  innerRing: 4,
  /** The gear behind the frame. */
  wheel: 5,
  /** The bridge that passes over the image and reads it. */
  scanner: 6,
  /** The wheel at the top of the slope. */
  winch: 7,
} as const;
export const PARTS = Object.keys(PART).length;

export const FLOOR_WHEEL = { x: 1.9, z: 0.2, radius: 11.1 };
/** How far the frame leans back, so it faces the camera. */
export const FRAME_TILT = -0.68;
export const WINCH = { x: SLOPE.left - 0.45, y: 4.55, z: SLOPE.z };

/** Space between the image and the frame around it, and how wide that is. */
const BED_GAP = 0.1;
const BED_WIDTH = 0.24;
/** z of the back and front end of the rails of the scanner. */
export const SCAN = [
  DIGIT.z - DIGIT.size / 2 - 0.1,
  DIGIT.z + DIGIT.size / 2 + 0.05,
] as const;

/**
 * A machine built around the network: solid metal, and the dots on it that
 * catch the light. See createMetal for the attributes of the dots.
 */
export function buildMachine() {
  const metal = createMetal({ density: 0.14 });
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
  const { fixed, floorWheel, frame, outerRing, innerRing, wheel, scanner, winch } =
    PART;

  // In the floor.
  band({
    part: floorWheel,
    inner: FLOOR_WHEEL.radius - 0.6,
    outer: FLOOR_WHEEL.radius,
    depth: 0.2,
    teeth: 150,
    tooth: 0.3,
    light: 1.1,
  });
  marks(floorWheel, 300, FLOOR_WHEEL.radius - 0.1, 0.4, 0.11, [1]);

  // Around the globe: a fixed frame, two rings that swing in it, and a gear.
  band({ part: frame, inner: 3.3, outer: 3.66, depth: 0.46 });
  marks(frame, 120, 3.6, 0.2, 0.24);
  band({ part: outerRing, inner: 2.98, outer: 3.18, depth: 0.26 });
  band({ part: innerRing, inner: 2.72, outer: 2.87, depth: 0.2 });
  band({
    part: wheel,
    inner: 3.45,
    outer: 3.78,
    depth: 0.18,
    z: -0.44,
    teeth: 84,
    tooth: 0.15,
    light: 1.1,
  });
  // The two supports that the frame rests on.
  for (const side of [-1, 1]) {
    const x = GLOBE.x + side * 4.12;
    column(fixed, [x, 0, GLOBE.z], 0.24, GLOBE.y + 0.5);
    column(fixed, [x, 0, GLOBE.z], 0.44, 0.3);
    column(fixed, [x, GLOBE.y - 0.32, GLOBE.z], 0.36, 0.64, 1.2);
  }

  // Around the image: a low frame, with the bridge of the scanner on top.
  const inside = DIGIT.size / 2 + BED_GAP;
  const outside = inside + BED_WIDTH;
  for (const side of [-1, 1]) {
    const near = side > 0 ? inside : -outside;
    box(
      fixed,
      [DIGIT.x + near, 0, DIGIT.z - outside],
      [BED_WIDTH, 0.5, outside * 2],
    );
    box(
      fixed,
      [DIGIT.x - outside, 0, DIGIT.z + near],
      [outside * 2, 0.22, BED_WIDTH],
    );
    column(scanner, [side * (inside + BED_WIDTH / 2), 0.5, 0], 0.13, 1.75);
  }
  box(scanner, [-outside, 2.1, -0.14], [outside * 2, 0.26, 0.28], 1.2);

  // Behind the answers: the pipes of an organ, highest in the middle.
  const pipes = ANSWERS * 2 + 1;
  const organZ = ANSWER_BARS.z - 1.05;
  for (let i = 0; i < pipes; i++) {
    const across = (i / (pipes - 1)) * 2 - 1;
    const height = 3.1 + 2.3 * (1 - Math.abs(across)) ** 0.8;
    const x = ANSWER_BARS.x + (across * ANSWER_BARS.spacing * ANSWERS) / 2;
    column(fixed, [x, 0, organZ], 0.15, height);
  }
  for (const side of [-1, 1]) {
    const x = ANSWER_BARS.x + side * 4.72;
    column(fixed, [x, 0, organZ], 0.26, 4.4);
    column(fixed, [x, 4.4, organZ], 0.36, 0.3, 1.2);
    column(fixed, [x, 0, organZ], 0.42, 0.3);
  }
  for (const z of [ANSWER_BARS.z - 0.62, ANSWER_BARS.z + 0.5]) {
    box(fixed, [ANSWER_BARS.x - 4.4, 0, z], [8.8, 0.16, 0.12]);
  }

  // At the top of the slope: two posts that carry a wheel.
  for (const side of [-1, 1]) {
    const z = SLOPE.z + side * (SLOPE.depth / 2 + 0.22);
    column(fixed, [WINCH.x, 0, z], 0.16, WINCH.y + 0.3);
    box(fixed, [SLOPE.left - 0.8, 0, z - 0.06], [SLOPE.width + 1.1, 0.16, 0.12]);
  }
  line(
    fixed,
    160,
    [WINCH.x, WINCH.y, WINCH.z - SLOPE.depth / 2 - 0.2],
    [WINCH.x, WINCH.y, WINCH.z + SLOPE.depth / 2 + 0.2],
  );
  band({
    part: winch,
    inner: 0.34,
    outer: 0.5,
    depth: 0.34,
    teeth: 18,
    tooth: 0.1,
    light: 1.2,
  });
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const end: Vector = [Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, 0.12];
    line(winch, 30, [0, 0, 0.12], end);
  }

  // Channels in the floor, along the way that the signal takes.
  const bedEdge = DIGIT.x + outside;
  for (const shift of [-0.3, 0.2]) {
    box(
      fixed,
      [bedEdge, 0, GLOBE.z + shift],
      [GLOBE.x - 4.56 - bedEdge, 0.14, 0.1],
    );
    box(
      fixed,
      [GLOBE.x + shift, 0, ANSWER_BARS.z + 1.6],
      [0.1, 0.14, 6.4],
    );
  }
  return { dots: metal.finish(), solid: solids.finish() };
}
