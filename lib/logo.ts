/**
 * The logo, in a box of 100 by 100: the letters R and W as one line, inside a
 * gear like the ones around the projects. Everything that shows the logo reads
 * it from here. After a change, run `node scripts/make-icons.mjs` once.
 */

const MIDDLE = 50;
const TEETH = 24;
/** Radius up to the teeth, their height, and the radius of the hole. */
const RADIUS = 44;
const TOOTH = 3.9;
const HOLE = 38.6;
/** Where a tooth starts to rise, and where it is at its top, as 0..1 of it. */
const TOOTH_SHAPE = [
  [0.194, 1],
  [0.35, 0],
  [0.65, 0],
  [0.806, 1],
] as const;

const round = (value: number) => Number(value.toFixed(2));

const rim = Array.from({ length: TEETH }, (_, tooth) =>
  TOOTH_SHAPE.map(([at, height]) => {
    const angle = ((tooth + at) / TEETH) * Math.PI * 2;
    const radius = RADIUS + height * TOOTH;
    return `${round(MIDDLE + Math.cos(angle) * radius)} ${round(MIDDLE + Math.sin(angle) * radius)}`;
  }).join("L"),
).join("L");

/** The outside of the gear, and the gear with its hole (fill rule evenodd). */
export const GEAR_RIM = `M${rim}Z`;
export const GEAR = `${GEAR_RIM}M50 ${round(MIDDLE - HOLE)}A${HOLE} ${HOLE} 0 1 1 49.99 ${round(MIDDLE - HOLE)}Z`;

/** A line, to be drawn with LETTER_WIDTH. The leg of the R starts the W. */
export const LETTERS =
  "M26 76V33.4H35.5Q45.6 33.4 45.6 42.6Q45.6 51.8 35.5 51.8H26M34.5 51.8L46.6 72L56 42L65.4 72L79.5 24";
export const LETTER_WIDTH = 6.8;
/** The letters are cut off here, so their tops and bottoms are flat. */
export const LETTERS_TOP = 30;
export const LETTERS_HEIGHT = 40;

/** The light on the gear: red from the left and cyan from the right. */
export const GEAR_LIGHT = [
  { at: 0.1, color: "red" },
  { at: 0.44, color: "muted" },
  { at: 0.56, color: "muted" },
  { at: 0.9, color: "cyan" },
] as const;
