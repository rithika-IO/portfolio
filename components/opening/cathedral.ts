import { SCENE_COLORS } from "@/lib/theme";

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
const TURN = Math.PI * 2;

type Rgb = readonly [number, number, number];
type Point = readonly [x: number, y: number, z?: number];

function rgb(hex: string): Rgb {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

const BRASS = rgb(SCENE_COLORS.brassLit);
const RED = rgb(SCENE_COLORS.red);
const CYAN = rgb(SCENE_COLORS.cyan);
const VIOLET = rgb(SCENE_COLORS.violet);
const BONE = rgb(SCENE_COLORS.bone);

function polar(angle: number, radius: number): Point {
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

/**
 * A cathedral made of dots: a nave of pointed arches that ends in a rose
 * window. Share lowers the number of dots for small screens.
 *
 * Gives two attributes per dot: its place with the speed at which it turns
 * around the middle of the window, and its colour with its brightness.
 */
export function buildCathedral(share: number) {
  const places: number[] = [];
  const tones: number[] = [];
  const random = Math.random;

  const dot = ([x, y, z = 0]: Point, spin: number, color: Rgb, light: number) => {
    places.push(x, y, END + z, spin);
    tones.push(...color, light * (0.55 + 0.9 * random()));
  };
  /** Dots along a curve. `at` gives the place for 0..1. */
  const line = (
    count: number,
    at: (t: number) => Point,
    color: Rgb,
    light: number,
    { spin = 0, spread = 0.012 } = {},
  ) => {
    for (let i = 0; i < count * share; i++) {
      const [x, y, z = 0] = at(random());
      const shake = () => (random() - 0.5) * spread;
      dot([x + shake(), y + shake(), z], spin, color, light);
    }
  };
  const disc = (count: number, radius: number, [x, y]: Point, color: Rgb, light: number, spin = 0) => {
    for (let i = 0; i < count; i++) {
      const [dx, dy] = polar(random() * TURN, radius * Math.sqrt(random()));
      dot([x + dx, y + dy], spin, color, light);
    }
  };

  // The rose window. Its rings turn against each other, like clockwork.
  const rings = [
    [3.3, 0], [3.2, 0], [2.62, 0.05], [2.52, 0.05],
    [1.66, -0.07], [1.56, -0.07], [0.7, 0.12], [0.62, 0.12],
  ] as const;
  for (const [radius, spin] of rings) {
    line(620 * radius, (t) => polar(t * TURN, radius), BRASS, 0.95, { spin });
  }

  const petals = (
    count: number,
    [inner, outer]: readonly [number, number],
    spin: number,
    colors: readonly Rgb[],
    glass: number,
  ) => {
    for (let i = 0; i < count; i++) {
      const at = (t: number, side: number) => {
        const width = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.8;
        const angle = ((i + 0.43 * side * width) * TURN) / count;
        return polar(angle, inner + (outer - inner) * t);
      };
      for (const side of SIDES) {
        line(190, (t) => at(t, side), BRASS, 0.9, { spin });
      }
      for (let n = 0; n < glass; n++) {
        const place = at(random(), (random() * 2 - 1) * 0.86);
        dot(place, spin, colors[i % colors.length], 1.15);
      }
    }
  };
  petals(8, [0.7, 1.56], -0.07, [RED], 800);
  petals(16, [1.66, 2.52], 0.05, [CYAN, RED], 900);

  for (let i = 0; i < 32; i++) {
    const center = polar((i * TURN) / 32, 2.91);
    line(
      150,
      (t) => {
        const [x, y] = polar(t * TURN, 0.25);
        return [center[0] + x, center[1] + y];
      },
      BRASS,
      0.9,
    );
    disc(230, 0.22, center, i % 2 ? CYAN : VIOLET, 1.15);
  }
  disc(700, 0.56, [0, 0], BONE, 0.9, 0.12);

  // The nave: up one column, over the point of the arch, down the other.
  const arch = (t: number, inset: number): Point => {
    const side = t < 0.5 ? -1 : 1;
    const climb = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const width = HALF - inset;
    if (climb < 0.5) {
      return [side * width, FLOOR + (SPRING - FLOOR) * climb * 2];
    }
    const angle = (climb - 0.5) * 2 * 1.12;
    return [
      side * width * (1.772 * Math.cos(angle) - 0.772),
      SPRING + RISE * Math.sin(angle) * 0.9,
    ];
  };
  for (let i = 0; i < ARCHES; i++) {
    const z = -i * ARCH_GAP;
    for (const inset of [0, 0.1, 0.24, 0.34]) {
      line(
        1500,
        (t) => {
          const [x, y] = arch(t, inset);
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

  return shuffle(places, tones);
}

/** Mixed order, so drawing only a part thins out the whole building evenly. */
function shuffle(places: number[], tones: number[]) {
  const count = places.length / 4;
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const aPlace = new Float32Array(count * 4);
  const aTone = new Float32Array(count * 4);
  order.forEach((from, to) => {
    for (let k = 0; k < 4; k++) {
      aPlace[to * 4 + k] = places[from * 4 + k];
      aTone[to * 4 + k] = tones[from * 4 + k];
    }
  });
  return { aPlace, aTone };
}
