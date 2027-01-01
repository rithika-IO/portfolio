import { createMetal, type Vector } from "@/lib/dots/metal";

/**
 * The machine that holds the atom, made of dots: a fixed frame on a stand,
 * three rings that pivot inside each other like a gyroscope, and a gear wheel
 * behind the frame that is driven by a small one. Radius 1 is the frame.
 * See createMetal for the attributes.
 */

/** Parts that move in their own way. INSTRUMENT_SHADER uses the same numbers. */
const FIXED = 0;
const OUTER_RING = 1;
const MIDDLE_RING = 2;
const INNER_RING = 3;
const WHEEL = 4;
const PINION = 5;

const TURN = Math.PI * 2;
/** Both wheels need teeth of the same size, so their radius follows from it. */
const WHEEL_TEETH = 108;
const PINION_TEETH = 18;
const WHEEL_RADIUS = 1.06;
const PINION_RADIUS = (WHEEL_RADIUS * PINION_TEETH) / WHEEL_TEETH;
const TOOTH = 0.032;
/** Behind the frame. */
const WHEEL_Z = -0.12;

/** How much faster the small wheel turns, and where its middle is. */
export const GEAR_RATIO = WHEEL_TEETH / PINION_TEETH;
const PINION_ANGLE = TURN * 0.615;
const PINION_DISTANCE = WHEEL_RADIUS + PINION_RADIUS + TOOTH * 0.55;
export const PINION_MIDDLE = [
  Math.cos(PINION_ANGLE) * PINION_DISTANCE,
  Math.sin(PINION_ANGLE) * PINION_DISTANCE,
] as const;

export function buildInstrument(share: number, hasStand: boolean) {
  const metal = createMetal({ share });
  const { dot, edge, line, band, marks } = metal;
  const random = Math.random;

  /** A short round pin from one radius to another, where two rings meet. */
  const pin = (
    part: number,
    axis: "x" | "y",
    from: number,
    to: number,
    radius: number,
  ) => {
    for (const side of [-1, 1]) {
      const place = (along: number, angle: number): Vector => {
        const across = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return axis === "y"
          ? [across, along * side, z]
          : [along * side, across, z];
      };
      for (let i = 0; i < 420 * share; i++) {
        const angle = random() * TURN;
        const across = Math.cos(angle);
        const z = Math.sin(angle);
        dot(
          part,
          place(from + (to - from) * random(), angle),
          axis === "y" ? [across, 0, z] : [0, across, z],
          0.9,
        );
        edge(part, place(random() < 0.5 ? from : to, angle));
      }
    }
  };

  // The fixed frame, with marks to measure angles and a bolt every 15 degrees.
  band({ part: FIXED, inner: 0.885, outer: 1, depth: 0.13 });
  marks(FIXED, 180, 0.988, 0.04, 0.066);
  for (let i = 0; i < 24; i++) {
    const angle = ((i + 0.5) * TURN) / 24;
    for (let n = 0; n < 70 * share; n++) {
      const turn = random() * TURN;
      edge(FIXED, [
        Math.cos(angle) * 0.918 + Math.cos(turn) * 0.013,
        Math.sin(angle) * 0.918 + Math.sin(turn) * 0.013,
        0.066,
      ]);
    }
  }

  // Each ring hangs on two pins in the ring around it.
  pin(FIXED, "y", 0.81, 0.885, 0.036);
  band({ part: OUTER_RING, inner: 0.735, outer: 0.81, depth: 0.1 });
  marks(OUTER_RING, 72, 0.803, 0.03, 0.051);
  pin(OUTER_RING, "x", 0.665, 0.735, 0.031);
  band({ part: MIDDLE_RING, inner: 0.6, outer: 0.665, depth: 0.085 });
  marks(MIDDLE_RING, 60, 0.658, 0.026, 0.043);
  pin(MIDDLE_RING, "y", 0.535, 0.6, 0.026);
  band({ part: INNER_RING, inner: 0.48, outer: 0.535, depth: 0.07 });

  // Four probes on the inner ring point at the middle of the atom.
  for (let i = 0; i < 4; i++) {
    const angle = ((i + 0.5) * TURN) / 4;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    for (let n = 0; n < 620 * share; n++) {
      const t = random();
      const radius = 0.2 + 0.28 * t;
      const size = 0.003 + 0.017 * t * t;
      const turn = random() * TURN;
      const across = Math.cos(turn);
      const z = Math.sin(turn);
      dot(
        INNER_RING,
        [
          x * radius - y * across * size,
          y * radius + x * across * size,
          z * size,
        ],
        [-y * across, x * across, z],
        1.1,
      );
    }
  }

  // The gears. Half a tooth of turn lets the small wheel fit between the teeth.
  band({
    part: WHEEL,
    inner: 0.96,
    outer: WHEEL_RADIUS,
    depth: 0.05,
    z: WHEEL_Z,
    teeth: WHEEL_TEETH,
    tooth: TOOTH,
    light: 1.2,
  });
  band({
    part: PINION,
    inner: PINION_RADIUS * 0.72,
    outer: PINION_RADIUS,
    depth: 0.05,
    z: WHEEL_Z,
    teeth: PINION_TEETH,
    tooth: TOOTH,
    middle: PINION_MIDDLE,
    light: 1.5,
  });
  band({
    part: PINION,
    inner: 0.014,
    outer: 0.04,
    depth: 0.08,
    z: WHEEL_Z,
    middle: PINION_MIDDLE,
  });
  for (let i = 0; i < 5; i++) {
    const angle = (i * TURN) / 5;
    for (const shift of [-0.007, 0.007]) {
      const spoke = (radius: number): Vector => [
        PINION_MIDDLE[0] + Math.cos(angle) * radius - Math.sin(angle) * shift,
        PINION_MIDDLE[1] + Math.sin(angle) * radius + Math.cos(angle) * shift,
        WHEEL_Z + 0.025,
      ];
      line(PINION, 70, spoke(0.04), spoke(PINION_RADIUS * 0.72));
    }
  }

  if (hasStand) buildStand();

  /** A turned column: its radius changes with the height. */
  function buildStand() {
    const profile = [
      [-0.99, 0.1], [-1.03, 0.15], [-1.06, 0.15], [-1.08, 0.085],
      [-1.17, 0.07], [-1.24, 0.1], [-1.25, 0.24], [-1.29, 0.24],
      [-1.3, 0.34], [-1.35, 0.34], [-1.36, 0.47], [-1.8, 0.47],
    ] as const;
    for (let i = 1; i < profile.length; i++) {
      const [top, topRadius] = profile[i - 1];
      const [bottom, bottomRadius] = profile[i];
      const fall = top - bottom;
      const spread = bottomRadius - topRadius;
      const length = Math.hypot(fall, spread);
      const size = Math.max(topRadius, bottomRadius);
      for (let n = 0; n < 26_000 * length * size * share; n++) {
        const t = random();
        const angle = random() * TURN;
        const radius = topRadius + spread * t;
        const out = fall / length;
        dot(
          FIXED,
          [Math.cos(angle) * radius, top - fall * t, Math.sin(angle) * radius],
          [Math.cos(angle) * out, spread / length, Math.sin(angle) * out],
          0.8,
        );
      }
      for (let n = 0; n < 2600 * bottomRadius * share; n++) {
        const angle = random() * TURN;
        // These do face a way, so the back of the stand stays hidden.
        const x = Math.cos(angle);
        const z = Math.sin(angle);
        dot(
          FIXED,
          [x * bottomRadius, bottom, z * bottomRadius],
          [x, 0, z],
          2.2,
        );
      }
    }
  }

  return metal.finish();
}
