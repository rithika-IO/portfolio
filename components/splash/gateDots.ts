import { loadFigures } from "@/components/figures/figureDots";
import { createPen, LIGHT, type Point, type Rgb } from "@/lib/dots/pen";
import { GEAR, LETTERS, LETTERS_HEIGHT, LETTERS_TOP, LETTER_WIDTH } from "@/lib/logo";

/**
 * The gate, in units of half its width. It stands on y = 0, and z points at the
 * visitor.
 */
export const GATE = { spring: 1.78, top: 2.98 };
/** The logo is the lock of the gate. */
export const LOCK = { y: 1.25, radius: 0.43 };
/** What a dot belongs to. gateShader.ts moves every part in its own way. */
export const PART = { wall: 0, leaf: 1, gear: 2, letters: 3, beam: 4, atom: 5, keeper: 6 };

const SIDES = [-1, 1] as const;
const FLAME: Rgb = [1, 0.78, 0.45];
const KEEPER = { aside: 1.68, scale: 0.5, z: 0.35, lookIn: 0.28 };

/** Height of a pointed arch at a distance from its middle. */
function archHeight(x: number, half = 1) {
  const cos = Math.min((Math.abs(x) / half + 1) / 2, 1);
  const rise = (GATE.top - GATE.spring) * (1 + (half - 1) * 1.1);
  return GATE.spring + (Math.sqrt(1 - cos * cos) / 0.866) * rise;
}

/** Up one side of an arch, over the point, and down the other side, for 0..1. */
function arch(t: number, half: number): Point {
  const side = t < 0.5 ? -1 : 1;
  const climb = t < 0.5 ? t * 2 : 2 - t * 2;
  if (climb < 0.55) return [side * half, (GATE.spring * climb) / 0.55];
  const x = half * (2 * Math.cos(((climb - 0.55) / 0.45) * (Math.PI / 3)) - 1);
  return [side * x, archHeight(x, half)];
}

/** A small window with a pointed top, for 0..1 of its outline. */
function niche(t: number, middle: number, half: number, floor: number, spring: number): Point {
  const side = t < 0.5 ? -1 : 1;
  const climb = t < 0.5 ? t * 2 : 2 - t * 2;
  if (climb < 0.7) return [middle + side * half, floor + ((spring - floor) * climb) / 0.7];
  const angle = ((climb - 0.7) / 0.3) * (Math.PI / 3);
  return [
    middle + side * half * (2 * Math.cos(angle) - 1),
    spring + half * 1.9 * Math.sin(angle),
  ];
}

/** Random places on the logo, from -1 to 1 with y up. Draws it once to find them. */
function logoPlaces(draw: (context: CanvasRenderingContext2D) => void, count: number) {
  const size = 300;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  context.scale(size / 100, size / 100);
  draw(context);
  const { data } = context.getImageData(0, 0, size, size);
  const inked: number[] = [];
  for (let i = 0; i < size * size; i++) if (data[i * 4 + 3] > 128) inked.push(i);
  // The teeth of the gear reach 47.9 of the 50 units around the middle.
  const at = (pixel: number) => (((pixel + Math.random()) / size) * 2 - 1) / 0.958;
  return Array.from({ length: inked.length ? count : 0 }, (): Point => {
    const pixel = inked[Math.floor(Math.random() * inked.length)];
    return [at(pixel % size), -at(Math.floor(pixel / size))];
  });
}

/** Adds what the shader needs to know about time: see aMix in gateShader.ts. */
function withMix({ aPlace, aTone }: { aPlace: Float32Array; aTone: Float32Array }) {
  return { aPlace, aTone, aMix: aTone.map(() => Math.random()) };
}

export function buildGate(share: number) {
  const pen = createPen(share);
  const { dot, line } = pen;
  const { brass, bone, red, cyan } = LIGHT;
  const random = Math.random;
  const { wall, leaf, gear, letters, beam, atom } = PART;
  const spread = 0.006;

  // The portal: one arch inside the other, each a little closer to us.
  const arches = [
    [1.05, 1], [1.1, 0.5], [1.2, 0.9], [1.25, 0.45], [1.36, 0.85], [1.5, 0.5],
  ] as const;
  arches.forEach(([half, light], index) => {
    const z = index * 0.09;
    line(3000, (t) => [...xy(arch(t, half)), z], brass, light, { spin: wall, spread });
  });
  for (const side of SIDES) {
    for (const [x, z] of [[1.22, 0.2], [1.31, 0.28], [1.4, 0.36]] as const) {
      line(500, (t) => [side * x, GATE.spring * t, z], brass, 0.45, { spin: wall, spread });
    }
    for (const y of [GATE.spring, GATE.spring - 0.05, 0.09, 0.04]) {
      line(300, (t) => [side * (1.04 + 0.44 * t), y, 0.3], bone, 0.7, { spin: wall, spread });
    }
    // A tall window in the wall beyond each keeper.
    const middle = side * 2.34;
    line(900, (t) => niche(t, middle, 0.14, 0.4, 1.44), brass, 0.7, { spin: wall, spread });
    for (let n = 0; n < 700 * share; n++) {
      const v = random();
      const width = Math.min(1, (1 - v) * 3.2 + 0.1);
      dot([middle + (random() * 2 - 1) * 0.12 * width, 0.42 + v * 1.16], wall, cyan, 0.55);
    }
  }
  line(1600, (t) => [(t * 2 - 1) * 3.4, 0, 0.1], brass, 0.7, { spin: wall, spread });

  /** On both halves of the gate, but not under the lock. */
  const isFree = ([x, y]: Point) => Math.hypot(x, y - LOCK.y) > LOCK.radius * 1.1;
  const both = (count: number, at: (t: number) => Point, color: Rgb, light: number) => {
    for (const side of SIDES) {
      for (let n = 0; n < count * share; n++) {
        const [x, y] = at(random());
        const place: Point = [side * (x + (random() - 0.5) * spread), y + (random() - 0.5) * spread, 0];
        if (isFree(place)) dot(place, leaf, color, light);
      }
    }
  };
  // Distances from the middle: 0 is the gap, and 1 is where the hinges are.
  for (const x of [0.012, 0.985]) both(1500, (t) => [x, archHeight(x) * t], brass, 0.95);
  for (const inset of [0.012, 0.045]) {
    both(1500, (t) => [t, archHeight(t) - inset], brass, inset > 0.02 ? 0.5 : 1);
  }
  for (const x of [0.16, 0.33, 0.5, 0.67, 0.84]) {
    both(520, (t) => [x, archHeight(x) * t], brass, 0.38);
  }
  for (const y of [1.69, 0.82, 0.11]) {
    for (const edge of [-0.03, 0.03]) both(700, (t) => [t, y + edge], bone, 0.7);
    for (let n = 0; n < 7; n++) {
      both(16, () => [0.07 + n * 0.143 + (random() - 0.5) * 0.02, y + (random() - 0.5) * 0.02], FLAME, 1.3);
    }
  }
  [0.27, 0.72].forEach((middle, index) => {
    both(900, (t) => niche(t, middle, 0.17, 0.16, 0.6), brass, 0.85);
    both(900, (t) => niche(t, middle, 0.17, 0.87, 1.45), brass, 0.85);
    both(800, (t) => [
      middle + (random() * 2 - 1) * 0.145 * Math.min(1, (1 - t) * 3),
      0.18 + t * 0.6,
    ], index ? red : cyan, 0.8);
  });

  const onLock = ([x, y]: Point): Point => [
    x * LOCK.radius,
    LOCK.y + y * LOCK.radius,
    0.02,
  ];
  const gearPlaces = logoPlaces((context) => context.fill(new Path2D(GEAR), "evenodd"), 8000 * share);
  for (const place of gearPlaces) dot(onLock(place), gear, bone, 0.95);
  const letterPlaces = logoPlaces((context) => {
    context.beginPath();
    context.rect(0, LETTERS_TOP, 100, LETTERS_HEIGHT);
    context.clip();
    context.lineWidth = LETTER_WIDTH;
    context.miterLimit = 8;
    context.stroke(new Path2D(LETTERS));
  }, 7000 * share);
  for (const place of letterPlaces) dot(onLock(place), letters, bone, 1);

  // Light from behind: through the gap first, and then out of the whole gate.
  for (let n = 0; n < 7000 * share; n++) {
    const away = n % 2 ? random() ** 2.5 * 0.55 : random() ** 2 * 0.03;
    dot([(random() < 0.5 ? -1 : 1) * away, random() * 2.9, 0.03], beam, FLAME, n % 2 ? 0.45 * (1 - away * 1.6) : 1.6);
  }
  for (let n = 0; n < 15_000 * share; n++) {
    const angle = random() * Math.PI * 2;
    const lobe = Math.cos(2 * angle);
    if (Math.abs(lobe) < random() * 0.8) continue;
    const radius = -Math.log(random() * random()) * 0.3;
    const turned = angle + 0.45;
    dot(
      [Math.cos(turned) * radius * 1.1, 1.5 + Math.sin(turned) * radius, -1.3],
      atom,
      lobe > 0 ? cyan : red,
      0.85,
    );
  }
  return withMix(pen.finish());
}

const xy = ([x, y]: Point) => [x, y] as const;

/**
 * The two keepers beside the gate, lit by their own lamps. They never turn here,
 * so their light is worked out once, and dark dots are left out.
 */
export async function loadKeepers(share: number, signal: AbortSignal) {
  const { aPlace, aSkin, aMix } = await loadFigures("keeper", signal);
  const { dot, finish } = createPen(1);
  const count = (aPlace.length / 4) * 0.9 * share;
  const lamp = [0, 0.66, 0.56];
  const { red, cyan } = LIGHT;

  for (const side of SIDES) {
    const cos = Math.cos(-side * KEEPER.lookIn);
    const sin = Math.sin(-side * KEEPER.lookIn);
    /** From a place on the sculpture to a place beside the gate. */
    const stand = (x: number, y: number, z: number): Point => [
      side * KEEPER.aside + (cos * x + sin * z) * KEEPER.scale,
      (y + 2.4) * KEEPER.scale,
      KEEPER.z + (cos * z - sin * x) * KEEPER.scale,
    ];
    for (let i = 0; i < count; i++) {
      const [x, y, z] = aPlace.subarray(i * 4, i * 4 + 3);
      const [nx, ny, nz, open] = aSkin.subarray(i * 4, i * 4 + 4);
      const facing = cos * nz - sin * nx;
      if (facing <= 0.02) continue;
      const aside = cos * nx + sin * nz;
      const [dx, dy, dz] = [lamp[0] - x, lamp[1] - y, lamp[2] - z];
      const far = Math.hypot(dx, dy, dz);
      const glow = (Math.max(nx * dx + ny * dy + nz * dz, 0) / far) * (open / (far * far * 2.2 + 0.12)) * 0.5;
      const edge = (1 - facing) ** 1.7 * open * 1.2;
      const isFlame = aMix[i * 4 + 3] > 0;
      const light = [0, 1, 2].map((k) =>
        isFlame
          ? FLAME[k] * 1.5
          : 0.05 * open +
            FLAME[k] * glow +
            edge * (red[k] * Math.max(-aside, 0) + cyan[k] * Math.max(aside, 0)),
      );
      const strength = Math.max(...light);
      if (Math.random() * 0.8 > strength * 2) continue;
      dot(
        stand(x, y, z),
        PART.keeper,
        [light[0] / strength, light[1] / strength, light[2] / strength],
        Math.min(0.45 + strength, 1.1),
      );
    }
    // The flame, and its glow in the air.
    for (let i = 0; i < 1500 * share; i++) {
      const isGlow = i % 3 === 0;
      const angle = Math.random() * Math.PI * 2;
      const radius = isGlow ? 0.1 + Math.random() ** 2 * 0.4 : Math.sqrt(Math.random()) * 0.1;
      dot(
        stand(Math.cos(angle) * radius, lamp[1] + Math.sin(angle) * radius, lamp[2] + 0.1),
        PART.keeper,
        FLAME,
        isGlow ? 0.5 * (1 - radius * 1.6) : 1.2,
      );
    }
  }
  return withMix(finish());
}
