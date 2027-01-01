/**
 * Geometry of the headline, needed to fly through its "O". The headline itself
 * is drawn by TechText, so layoutLine() repeats its left-aligned layout.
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

interface Line {
  font: string;
  text: string;
  x: number;
  baseline: number;
}

/** All positions are relative to the top left of the stage. */
export interface Headline {
  /** One line, or two on phones. */
  lines: readonly Line[];
  bottom: number;
  /** Middle of the hole in the first "O", and its width. */
  hole: { x: number; y: number; width: number; path: Path2D };
}

/** Repeats the layout of every TechText that is visible in `group`. */
export function measureHeadline(
  context: CanvasRenderingContext2D,
  group: HTMLElement,
  stage: { left: number; top: number },
): Headline {
  const boxes = [
    ...group.querySelectorAll<HTMLElement>("[data-headline]"),
  ].filter((box) => box.clientWidth > 0);
  context.setTransform(1, 0, 0, 1, 0, 0);

  const measured = boxes.map((box) => {
    const text = box.dataset.headline ?? "";
    const family = getComputedStyle(box.firstElementChild ?? box).fontFamily;
    const { left, top } = box.getBoundingClientRect();
    const inner = layoutLine(
      context,
      text,
      family,
      box.clientWidth,
      box.clientHeight,
    );
    return {
      font: inner.font,
      text,
      size: inner.size,
      x: left - stage.left + inner.x,
      baseline: top - stage.top + inner.baseline,
    };
  });

  const [first] = measured;
  const last = measured[measured.length - 1];
  context.font = first.font;
  const unit = first.size / 1000;
  const originX =
    first.x + context.measureText(first.text.split("O")[0]).width;
  return {
    lines: measured,
    bottom: last.baseline + last.size * 0.06,
    hole: {
      x: originX + CENTER_X * unit,
      y: first.baseline - ((HOLE.top + HOLE.bottom) / 2) * unit,
      width: (HOLE.right - HOLE.left) * unit,
      path: holePath(originX, first.baseline, unit),
    },
  };
}

function layoutLine(
  context: CanvasRenderingContext2D,
  text: string,
  family: string,
  width: number,
  height: number,
) {
  const fontAt = (size: number) => `${FONT_WEIGHT} ${size}px ${family}`;
  const inkOf = (size: number) => {
    context.font = fontAt(size);
    const ink = context.measureText(text);
    return {
      left: ink.actualBoundingBoxLeft,
      width: Math.max(ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight, 1),
      ascent: ink.actualBoundingBoxAscent,
      height: Math.max(
        ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent,
        1,
      ),
    };
  };

  const largest = inkOf(MAX_FONT_SIZE);
  const size =
    MAX_FONT_SIZE *
    Math.min(
      1,
      (width - INSET - RIGHT_MARGIN) / largest.width,
      (height * HEIGHT_SHARE) / largest.height,
    );
  const ink = inkOf(size);
  return {
    font: fontAt(size),
    size,
    x: INSET + ink.left,
    baseline: (height - ink.height) / 2 + ink.ascent,
  };
}

interface View {
  scale: number;
  moveX: number;
  moveY: number;
  pixelRatio: number;
}

function prepare(
  context: CanvasRenderingContext2D,
  { scale, moveX, moveY, pixelRatio }: View,
) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  return () =>
    context.setTransform(
      scale * pixelRatio,
      0,
      0,
      scale * pixelRatio,
      moveX * pixelRatio,
      moveY * pixelRatio,
    );
}

/** A solid wall with a hole where the "O" is. Without a headline: no wall. */
export function drawWall(
  context: CanvasRenderingContext2D,
  headline: Headline | null,
  view: View,
  color: string,
) {
  const zoom = prepare(context, view);
  if (!headline) return;
  context.fillStyle = color;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  zoom();
  context.globalCompositeOperation = "destination-out";
  context.fill(headline.hole.path);
  context.globalCompositeOperation = "source-over";
}

export function drawLetters(
  context: CanvasRenderingContext2D,
  headline: Headline | null,
  view: View,
  color: string,
) {
  const zoom = prepare(context, view);
  if (!headline) return;
  zoom();
  context.fillStyle = color;
  for (const { font, text, x, baseline } of headline.lines) {
    context.font = font;
    context.fillText(text, x, baseline);
  }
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
