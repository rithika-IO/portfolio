import {
  createPen,
  drawRoseWindow,
  LIGHT,
  pointedArch,
  type Point,
} from "@/lib/dots/pen";

/** The hall that the machine stands in. Wider than a bay of racks. */
export const HALL = {
  middle: 1.6,
  half: 12,
  /** z of the first arch, nearest the entrance, and of the back wall. */
  front: 12,
  back: -18,
  /** Where the columns end and the arches begin. */
  spring: 7,
  rise: 9.5,
};

/** The rose window in the back wall. */
export const WINDOW = { x: HALL.middle, y: 5.6, scale: 1.34 };

const ARCHES = 8;
const GAP = (HALL.front - HALL.back) / (ARCHES - 1);
const SIDES = [-1, 1] as const;

/** See createPen for the attributes. */
export function buildHall() {
  const pen = createPen(1);
  const { dot, line } = pen;
  const { brass, red, cyan, bone } = LIGHT;
  const random = Math.random;
  const { middle, half, front, back, spring, rise } = HALL;
  const spread = 0.05;

  drawRoseWindow(
    pen.moved(([x, y]) => [
      WINDOW.x + x * WINDOW.scale,
      WINDOW.y + y * WINDOW.scale,
      back,
    ]),
  );

  for (let i = 0; i < ARCHES; i++) {
    const z = front - i * GAP;
    for (const inset of [0, 0.22, 0.6, 0.82]) {
      const at = (t: number): Point => {
        const [x, y] = pointedArch(t, { half: half - inset, floor: 0, spring, rise });
        return [middle + x, y, z];
      };
      line(1500, at, brass, 0.75, { spread });
    }
    for (const side of SIDES) {
      const wall = middle + side * half;
      const inwards = (t: number) => wall - side * t;
      // The foot and the head of each column.
      for (const y of [spring, spring - 0.3, 0.5, 0.15]) {
        line(150, (t) => [inwards(t * 1.15 - 0.15), y, z], bone, 0.4, { spread });
      }
      // Candles on the floor. Their size shows how tall the columns are.
      for (let n = 0; n < 46; n++) {
        const depth = z + (random() - 0.5) * 1.7;
        dot([inwards(1 + random() * 0.9), 0.06 + random() * 0.3, depth], 0, brass, 1.6);
      }

      if (i === ARCHES - 1) continue;
      // A tall window in the wall, between this arch and the next.
      const from = z - GAP / 2;
      const taper = (v: number) => Math.min(1, (1 - v) * 3.4);
      const glass = i % 2 ? red : cyan;
      for (let n = 0; n < 620; n++) {
        const v = random();
        const depth = from + (random() * 2 - 1) * 1.05 * taper(v);
        dot([wall, 1.5 + v * 5, depth], 0, glass, 0.75);
      }
      for (const edge of SIDES) {
        line(
          200,
          (v) => [wall, 1.5 + v * 5, from + edge * 1.2 * taper(v)],
          brass,
          0.65,
          { spread },
        );
      }
      // Lamps along a walkway above the windows.
      for (let n = 0; n < 9; n++) {
        dot([inwards(0.15), spring + 0.75, z - ((n + 0.5) * GAP) / 9], 0, bone, 1.5);
      }
    }
  }

  for (const side of SIDES) {
    for (const y of [0.05, spring, spring + 0.55]) {
      const wall = middle + side * half;
      line(1500, (t) => [wall, y, front + (back - front) * t], brass, 0.5, { spread });
    }
  }
  for (const y of [0.05, 1.9]) {
    line(900, (t) => [middle + (t * 2 - 1) * half, y, back], brass, 0.6, { spread });
  }
  for (let n = 0; n < 2200; n++) {
    const x = middle + (random() * 2 - 1) * half;
    dot([x, random() * 13, front + (back - front) * random()], 0, bone, 0.3);
  }
  return pen.finish();
}
