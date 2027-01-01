import { SCENE_COLORS } from "@/lib/theme";

export type Rgb = readonly [number, number, number];
export type Point = readonly [x: number, y: number, z?: number];

export const TURN = Math.PI * 2;

export function rgb(hex: string): Rgb {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export const LIGHT = {
  brass: rgb(SCENE_COLORS.brassLit),
  red: rgb(SCENE_COLORS.red),
  cyan: rgb(SCENE_COLORS.cyan),
  violet: rgb(SCENE_COLORS.violet),
  bone: rgb(SCENE_COLORS.bone),
};

export function polar(angle: number, radius: number): Point {
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

/**
 * One half of a pointed arch and then the other, for 0..1: up a column, over
 * the point, and down. Half is half the width, and the arch starts to bend at
 * the height of spring.
 */
export function pointedArch(
  t: number,
  {
    half,
    floor,
    spring,
    rise,
  }: { half: number; floor: number; spring: number; rise: number },
): Point {
  const side = t < 0.5 ? -1 : 1;
  const climb = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  if (climb < 0.5) return [side * half, floor + (spring - floor) * climb * 2];
  const angle = (climb - 0.5) * 2 * 1.12;
  return [
    side * half * (1.772 * Math.cos(angle) - 0.772),
    spring + rise * Math.sin(angle) * 0.9,
  ];
}

/**
 * Draws with glowing dots that have a colour of their own. Share lowers the
 * number of dots in lines. Gives two attributes per dot: its place with the
 * speed at which it turns, and its colour with its brightness.
 */
export function createPen(share: number) {
  const places: number[] = [];
  const tones: number[] = [];
  const random = Math.random;

  /** Tools that draw somewhere else: `move` gets every place before it is kept. */
  const tools = (move: (place: Point) => Point) => {
    const dot = (place: Point, spin: number, color: Rgb, light: number) => {
      const [x, y, z = 0] = move(place);
      places.push(x, y, z, spin);
      tones.push(...color, light * (0.55 + 0.9 * random()));
    };
    return {
      dot,
      /** Dots along a curve. `at` gives the place for 0..1. */
      line(
        count: number,
        at: (t: number) => Point,
        color: Rgb,
        light: number,
        { spin = 0, spread = 0.012 } = {},
      ) {
        for (let i = 0; i < count * share; i++) {
          const [x, y, z = 0] = at(random());
          const shake = () => (random() - 0.5) * spread;
          dot([x + shake(), y + shake(), z], spin, color, light);
        }
      },
      disc(
        count: number,
        radius: number,
        [x, y]: Point,
        color: Rgb,
        light: number,
        spin = 0,
      ) {
        for (let i = 0; i < count; i++) {
          const [dx, dy] = polar(random() * TURN, radius * Math.sqrt(random()));
          dot([x + dx, y + dy], spin, color, light);
        }
      },
    };
  };

  return {
    ...tools((place) => place),
    moved: tools,
    /** In mixed order, so drawing a part of them thins out everything evenly. */
    finish() {
      const count = places.length / 4;
      const order = Uint32Array.from({ length: count }, (_, i) => i);
      for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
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
    },
  };
}

export type PenTools = ReturnType<ReturnType<typeof createPen>["moved"]>;

/** A round stained-glass window with radius 3.3. */
export function drawRoseWindow({ dot, line, disc }: PenTools) {
  const { brass, red, cyan, violet, bone } = LIGHT;
  const random = Math.random;

  // Its rings turn against each other, like clockwork.
  const rings = [
    [3.3, 0], [3.2, 0], [2.62, 0.05], [2.52, 0.05],
    [1.66, -0.07], [1.56, -0.07], [0.7, 0.12], [0.62, 0.12],
  ] as const;
  for (const [radius, spin] of rings) {
    line(620 * radius, (t) => polar(t * TURN, radius), brass, 0.95, { spin });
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
      for (const side of [-1, 1]) {
        line(190, (t) => at(t, side), brass, 0.9, { spin });
      }
      for (let n = 0; n < glass; n++) {
        const place = at(random(), (random() * 2 - 1) * 0.86);
        dot(place, spin, colors[i % colors.length], 1.15);
      }
    }
  };
  petals(8, [0.7, 1.56], -0.07, [red], 800);
  petals(16, [1.66, 2.52], 0.05, [cyan, red], 900);

  for (let i = 0; i < 32; i++) {
    const center = polar((i * TURN) / 32, 2.91);
    line(
      150,
      (t) => {
        const [x, y] = polar(t * TURN, 0.25);
        return [center[0] + x, center[1] + y];
      },
      brass,
      0.9,
    );
    disc(230, 0.22, center, i % 2 ? cyan : violet, 1.15);
  }
  disc(700, 0.56, [0, 0], bone, 0.9, 0.12);
}
