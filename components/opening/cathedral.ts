import {
  createPen,
  drawRoseWindow,
  LIGHT,
  pointedArch,
} from "@/lib/dots/pen";

/** Distance to the rose window at the end of the nave. */
const END = 14;
/** The nave: half its width, where the arches start to bend, and the floor. */
const HALF = 3.75;
const SPRING = 0.9;
const RISE = 5.2;
const FLOOR = -3.5;
const ARCHES = 9;
const ARCH_GAP = 1.25;
const DEPTH = 10.5;
const SIDES = [-1, 1] as const;

const { brass: BRASS, red: RED, cyan: CYAN, bone: BONE } = LIGHT;

/**
 * A cathedral made of dots: a nave of pointed arches that ends in a rose
 * window. Share lowers the number of dots for small screens. See createPen for
 * the attributes.
 */
export function buildCathedral(share: number) {
  const pen = createPen(share);
  const random = Math.random;
  const { dot, line, ...away } = pen.moved(([x, y, z = 0]) => [x, y, END + z]);
  drawRoseWindow({ dot, line, ...away });

  // The nave: up one column, over the point of the arch, down the other.
  for (let i = 0; i < ARCHES; i++) {
    const z = -i * ARCH_GAP;
    for (const inset of [0, 0.1, 0.24, 0.34]) {
      line(
        1500,
        (t) => {
          const [x, y] = pointedArch(t, {
            half: HALF - inset,
            floor: FLOOR,
            spring: SPRING,
            rise: RISE,
          });
          return [x, y, z];
        },
        BRASS,
        0.95,
        { spread: 0.018 },
      );
    }
    for (const side of SIDES) {
      for (const y of [SPRING, SPRING - 0.12, FLOOR + 0.35]) {
        line(110, (t) => [side * (HALF + 0.1 - t * 0.55), y, z], BONE, 0.8);
      }
      // Candles. Their size shows how tall the columns are.
      for (let n = 0; n < 26; n++) {
        const x = side * (HALF - 0.55 - random() * 0.5);
        dot([x, FLOOR + random() * 0.16, z - random() * 0.3], 0, BRASS, 1.5);
      }
      // A tall window in the side wall, between this arch and the next.
      const middle = z - ARCH_GAP / 2;
      const taper = (v: number) => Math.min(1, (1 - v) * 3.2);
      const glass = i % 2 ? RED : CYAN;
      for (let n = 0; n < 700; n++) {
        const v = random();
        const depth = middle + (random() * 2 - 1) * 0.3 * taper(v);
        dot([side * HALF, -1.7 + v * 2.5, depth], 0, glass, 0.8);
      }
      for (const edge of SIDES) {
        line(
          150,
          (v) => [side * HALF, -1.7 + v * 2.5, middle + edge * 0.33 * taper(v)],
          BRASS,
          0.7,
        );
      }
    }
  }

  // Lines along the walls and the floor, and dust in the air.
  for (const side of SIDES) {
    for (const y of [SPRING, FLOOR, SPRING + 0.25, -2]) {
      line(1500, (t) => [side * HALF, y, -t * DEPTH], BRASS, 0.5);
    }
  }
  for (let i = -4; i <= 4; i++) {
    line(520, (t) => [(i * HALF) / 4, FLOOR, -t * DEPTH], BRASS, 0.38);
  }
  for (let i = 0; i < 22; i++) {
    line(240, (t) => [(t * 2 - 1) * HALF, FLOOR, -i * 0.5], BRASS, 0.34);
  }
  for (let n = 0; n < 2600; n++) {
    const x = (random() * 2 - 1) * HALF;
    dot([x, FLOOR + random() * 7, -random() * 11], 0, BONE, 0.28);
  }

  return pen.finish();
}
