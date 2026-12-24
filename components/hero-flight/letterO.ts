/**
 * Geometry of the headline, needed to fly through its "O". The headline itself
 * is drawn by TechText, so layoutHeadline() repeats its left-aligned layout.
 * If those rules change in TechText, change them here as well.
 */

/** Same values as TECH_TEXT_PROPS in HeroHeadline and INSET in TechText. */
const MAX_FONT_SIZE = 400;
const FONT_WEIGHT = 400;
const INSET = 24;
const RIGHT_MARGIN = 12;
const HEIGHT_SHARE = 0.66;

/** The hole of the "O" in Bebas Neue, in thousandths of the font size. */
const HOLE = { left: 143, right: 257, bottom: 90, top: 610, corner: 69 };
const CENTER_X = (HOLE.left + HOLE.right) / 2;

export interface Headline {
  font: string;
  size: number;
  baseline: number;
  glyphs: readonly { char: string; x: number }[];
  /** Middle of the hole, and its width. */
  hole: { x: number; y: number; width: number; path: Path2D };
}

/** Positions are relative to the top left of the headline box. */
export function layoutHeadline(
  context: CanvasRenderingContext2D,
  text: string,
  family: string,
  width: number,
  height: number,
): Headline {
  const fontAt = (size: number) => `${FONT_WEIGHT} ${size}px ${family}`;
  context.font = fontAt(MAX_FONT_SIZE);
  let ink = context.measureText(text);
  const fit = Math.min(
    1,
    (width - INSET - RIGHT_MARGIN) /
      Math.max(ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight, 1),
    (height * HEIGHT_SHARE) /
      Math.max(ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent, 1),
  );

  const size = MAX_FONT_SIZE * fit;
  const font = fontAt(size);
  context.font = font;
  ink = context.measureText(text);
  const inkHeight = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
  const start = INSET + ink.actualBoundingBoxLeft;
  const baseline = (height - inkHeight) / 2 + ink.actualBoundingBoxAscent;

  const glyphs = Array.from(text).map((char, index) => ({
    char,
    x:
      start +
      context.measureText(text.slice(0, index + 1)).width -
      context.measureText(char).width,
  }));

  const unit = size / 1000;
  const originX = glyphs.find(({ char }) => char === "O")?.x ?? start;
  return {
    font,
    size,
    baseline,
    glyphs,
    hole: {
      x: originX + CENTER_X * unit,
      y: baseline - ((HOLE.top + HOLE.bottom) / 2) * unit,
      width: (HOLE.right - HOLE.left) * unit,
      path: holePath(originX, baseline, unit),
    },
  };
}

function holePath(originX: number, baseline: number, unit: number) {
  const x = (value: number) => originX + value * unit;
  const y = (value: number) => baseline - value * unit;
  const { left, right, bottom, top, corner } = HOLE;

  const path = new Path2D();
  path.moveTo(x(right), y(bottom + corner));
  path.lineTo(x(right), y(top - corner));
  path.quadraticCurveTo(x(right), y(top), x(CENTER_X), y(top));
  path.quadraticCurveTo(x(left), y(top), x(left), y(top - corner));
  path.lineTo(x(left), y(bottom + corner));
  path.quadraticCurveTo(x(left), y(bottom), x(CENTER_X), y(bottom));
  path.quadraticCurveTo(x(right), y(bottom), x(right), y(bottom + corner));
  path.closePath();
  return path;
}
