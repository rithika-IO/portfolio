import { smooth, within } from "@/components/system-map/timeline";
import { rgb } from "@/lib/dots/pen";
import { PALETTE, type Accent } from "@/lib/theme";

/** How far down the window the line is drawn, from 0 to 1. */
const DRAWN_TO = 0.72;
/** Distance between two dots of a strand, in pixels. */
const STEP = 2.7;
/** Height of one full twist, and how fast the strands turn. */
const TWIST = 190;
const TURN_SPEED = 0.55;
/** Above the first point the line is still loose dust. */
const DUST = 190;
/** Below the end, the next part is only a cloud of places it could take. */
const CLOUD = 170;
/** Height over which a new strand finds its place between the others. */
const JOIN = 170;
/** The canvas is higher than the window, so it has to move less often. */
const TILE = 1.6;
const MAX_DPR = 1.75;
/** Narrower than this, everything is drawn smaller. */
const NARROW = 768;
/** Every certificate has its own colour. In the line, all of them turn to gold. */
const JOINED: Accent = "brass";
/** Steps from one colour to the other. */
const SHADES = 12;
/** Strands that belong to the studies. Certificates add one each. */
const STUDY_COLORS: readonly Accent[] = ["bone", "bone", "bone"];

interface Point {
  x: number;
  y: number;
}

interface Strand {
  color: string;
  /** From its own colour to the colour that it has in the line. */
  shades: readonly string[];
  /** Where it joins the line. From there on it stays in it. */
  joinsAt: number;
  /** The way it takes before that, beside the line. */
  branch?: { from: number; to: number; side: number; bend: number };
}

interface Mark extends Point {
  color: string;
  /** More rings for every step. */
  rings: number;
  /** How far it has appeared, 0..1. */
  shown: number;
}

interface Line {
  strands: readonly Strand[];
  marks: Mark[];
  x: number;
  start: number;
  /** Where it leaves the history, and where it arrives in the next section. */
  leavesAt: number;
  end: Point;
  /** Top and bottom of words that it goes around, off the edge of the screen. */
  detour: readonly [number, number] | null;
}

/** All steps from one colour to another, both included. */
function shadesBetween(from: Accent, to: Accent) {
  const start = rgb(PALETTE[from]);
  const end = rgb(PALETTE[to]);
  return Array.from({ length: SHADES }, (_, step) => {
    const mixed = start.map((value, index) =>
      Math.round(255 * (value + ((end[index] - value) * step) / (SHADES - 1))),
    );
    return `rgb(${mixed.join(" ")})`;
  });
}

/** Repeatable pseudo random number in 0..1, so still dots stay still. */
function noise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * Draws one line from the first school to the transmitter in Contact. It starts
 * as a single strand. Every step of the studies and every certificate adds a
 * strand that stays in it, so it grows into a cable. Finds its places through
 * data attributes: [data-lane] with [data-main], [data-point] and data-branch,
 * [data-line-end], [data-line-under] for something that lies on top of it, and
 * [data-line-avoid] for everything in its way on a phone. Elements with
 * [data-reach] get `data-off` until the line arrives at their top.
 */
export function createLineCanvas(canvas: HTMLCanvasElement, root: HTMLElement) {
  const context = canvas.getContext("2d");
  if (!context) return null;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let line: Line | null = null;
  let stops: readonly { element: Element; top: number }[] = [];
  let width = 0;
  let total = 0;
  /** Top of the canvas inside the root, and its height. */
  let tileTop = 0;
  let tileHeight = 0;
  let unit = 1;
  let time = 0;
  let lastFrame = 0;
  let rafId = 0;
  let isOnScreen = false;

  const measure = () => {
    const origin = root.getBoundingClientRect();
    const placeOf = (element: Element): Point => {
      const box = element.getBoundingClientRect();
      return {
        x: box.left - origin.left + box.width / 2,
        y: box.top - origin.top + box.height / 2,
      };
    };
    width = origin.width;
    total = origin.height;
    unit = window.innerWidth < NARROW ? 0.5 : 1;

    // The bends are given in rem.
    const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);

    const strands: Strand[] = [];
    const marks: Mark[] = [];
    let x = 0;
    for (const lane of root.querySelectorAll<HTMLElement>("[data-lane]")) {
      const main = lane.querySelector("[data-main]");
      const point = lane.querySelector("[data-point]");
      if (!main) continue;
      x = placeOf(main).x;
      const color = lane.dataset.branch as Accent | undefined;
      const place = point && placeOf(point);
      if (color && place) {
        const { top, bottom } = lane.getBoundingClientRect();
        const from = top - origin.top;
        strands.push({
          color: PALETTE[color],
          shades: shadesBetween(color, JOINED),
          joinsAt: bottom - origin.top,
          branch: {
            from,
            to: bottom - origin.top,
            side: place.x - x,
            bend: parseFloat(getComputedStyle(lane).getPropertyValue("--bend")) * rootSize,
          },
        });
      } else if (place && strands.length < STUDY_COLORS.length) {
        const study = STUDY_COLORS[strands.length];
        strands.push({
          color: PALETTE[study],
          shades: shadesBetween(study, study),
          joinsAt: place.y,
        });
      }
      if (place) {
        marks.push({
          ...place,
          color: PALETTE[color ?? "bone"],
          rings: color ? 2 : Math.min(strands.length, 3),
          // Keeps what is on already after a resize.
          shown: line?.marks[marks.length]?.shown ?? 0,
        });
      }
    }
    const target = root.querySelector("[data-line-end]");
    const last = marks.at(-1);
    if (!last || !target) return;
    const words = Array.from(root.querySelectorAll("[data-line-avoid]"), (element) =>
      element.getBoundingClientRect(),
    );
    const isInTheWay = words.length > 0 && unit < 1;
    // Goes straight down until it is hidden, and turns to the end from there.
    const cover = root.querySelector("[data-line-under]")?.getBoundingClientRect();
    const straightTo = cover && !isInTheWay ? cover.bottom - origin.top - 70 : 0;
    line = {
      strands,
      marks,
      x,
      start: marks[0].y,
      leavesAt: Math.max(last.y + 40 * unit, straightTo),
      end: placeOf(target),
      detour: isInTheWay
        ? [
            Math.min(...words.map(({ top }) => top)) - origin.top,
            Math.max(...words.map(({ bottom }) => bottom)) - origin.top,
          ]
        : null,
    };
    stops = Array.from(root.querySelectorAll("[data-reach]"), (element) => ({
      element,
      top: element.getBoundingClientRect().top - origin.top,
    }));

    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    tileHeight = Math.min(window.innerHeight * TILE, total);
    canvas.style.height = `${tileHeight}px`;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(tileHeight * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    moveTile(true);
  };

  /** Keeps the canvas over the part of the page that is on screen. */
  const moveTile = (isForced = false) => {
    const top = -root.getBoundingClientRect().top;
    const bottom = top + window.innerHeight;
    const isCovered = top >= tileTop && bottom <= tileTop + tileHeight;
    if (isCovered && !isForced) return;
    const wanted = top - (tileHeight - window.innerHeight) / 2;
    tileTop = Math.round(Math.min(Math.max(wanted, 0), total - tileHeight));
    canvas.style.transform = `translateY(${tileTop}px)`;
  };

  const dot = (x: number, y: number, size: number, alpha: number) => {
    context.globalAlpha = alpha;
    context.fillRect(x - size / 2, y - size / 2, size, size);
  };

  const glow = ({ x, y }: Point, radius: number, color: string, alpha: number) => {
    const light = context.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, "transparent");
    context.globalAlpha = alpha;
    context.fillStyle = light;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };

  /** A point in time: a small wheel that turns, with a light in its middle. */
  const drawMark = ({ x, y, color, rings, shown }: Mark) => {
    if (shown <= 0.01) return;
    const size = (0.6 + 0.4 * shown) * (unit < 1 ? 0.72 : 1);
    glow({ x, y }, 46 * size, color, 0.34 * shown);
    context.fillStyle = PALETTE.void;
    context.globalAlpha = 0.9 * shown;
    context.beginPath();
    context.arc(x, y, (9 + rings * 5) * size, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = color;
    context.strokeStyle = color;
    for (let ring = 0; ring < rings; ring++) {
      const radius = (11 + ring * 5.5) * size;
      const way = ring % 2 ? -1 : 1;
      context.globalAlpha = (0.85 - ring * 0.2) * shown;
      context.lineWidth = ring === 0 ? 1.6 : 1;
      context.setLineDash(ring % 2 ? [2, 3.5] : []);
      context.lineDashOffset = time * 6 * way;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.stroke();
    }
    context.setLineDash([]);
    context.globalAlpha = shown;
    context.fillStyle = PALETTE.bone;
    context.beginPath();
    context.arc(x, y, 4.2 * size, 0, Math.PI * 2);
    context.fill();
  };

  const draw = (drawnTo: number) => {
    if (!line) return;
    const { strands, marks, x: mainX, start, leavesAt, end, detour } = line;
    context.clearRect(0, 0, width, tileHeight);
    context.save();
    context.translate(0, -tileTop);

    const arrivesAt = end.y - 26 * unit;
    const outside = width + 40;
    const xAt = (y: number) => {
      if (!detour) {
        return mainX + (end.x - mainX) * smooth(within(y, [leavesAt, arrivesAt]));
      }
      const [top, bottom] = detour;
      return y < top
        ? mainX + (outside - mainX) * smooth(within(y, [leavesAt, top - 16]))
        : outside + (end.x - outside) * smooth(within(y, [bottom, arrivesAt]));
    };
    const studies = strands.filter(({ branch }) => !branch).length;
    /** How many strands the line has at a height. Grows little by little. */
    const countAt = (y: number) =>
      strands.reduce(
        (sum, { joinsAt }, index) =>
          sum + (index === 0 ? 1 : smooth(within(y, [joinsAt, joinsAt + JOIN]))),
        0,
      );
    const radiusAt = (y: number, count: number) =>
      (2.5 + 3.1 * count) *
      unit *
      // Pulled together where it goes into the transmitter.
      (1 - 0.72 * smooth(within(y, [end.y - 150 * unit, end.y])));

    /** One dot, which is loose dust before the start and a cloud after the end. */
    const place = (x: number, y: number, depth: number, seed: number) => {
      const dust = within(start - y, [0, DUST]);
      const cloud = smooth(within(y - drawnTo, [-12, CLOUD]));
      const loose = Math.max(dust * 70, cloud * 34) * unit;
      const drift = Math.sin(time * 0.7 + seed * 40) * loose * 0.2;
      const jumpX = (noise(seed) + noise(seed + 0.3) - 1) * loose + drift;
      const jumpY = (noise(seed + 0.6) - 0.5) * loose;
      const front = 0.5 + 0.5 * depth;
      // The newest part glows a little.
      const fresh = Math.exp(-(((y - drawnTo + 30) / 60) ** 2));
      const alpha =
        (0.28 + 0.72 * front) * (1 - 0.86 * cloud) * (1 - dust) ** 1.5 +
        0.25 * fresh * (1 - cloud);
      const size = (1.1 + 1.35 * front) * (unit < 1 ? 0.85 : 1);
      dot(x + jumpX, y + jumpY, size, Math.min(alpha, 1));
    };

    const top = Math.max(tileTop - 20, start - DUST);
    const bottom = Math.min(tileTop + tileHeight + 20, end.y);

    // The strands of the line. Those at the back are drawn first.
    for (const isFront of [false, true]) {
      strands.forEach(({ shades, branch, joinsAt }, index) => {
        const from = branch || index > 0 ? Math.max(top, joinsAt) : top;
        for (let y = from; y < bottom; ) {
          const count = countAt(y);
          const slope = (xAt(y + 1) - xAt(y - 1)) / 2;
          const length = Math.hypot(1, slope);
          // Studies come first, so strands keep their place when more arrive.
          const order = branch ? index : Math.min(index, studies);
          const angle =
            (y / TWIST) * Math.PI * 2 -
            time * TURN_SPEED +
            (order * Math.PI * 2) / Math.max(count, 1);
          const depth = Math.cos(angle);
          if (depth >= 0 === isFront) {
            const joined =
              index === 0 ? 1 : smooth(within(y, [joinsAt, joinsAt + JOIN]));
            const out = Math.sin(angle) * radiusAt(y, count) * joined;
            context.fillStyle = shades[Math.round(joined * (SHADES - 1))];
            place(
              xAt(y) + out / length,
              y - (out * slope) / length,
              depth,
              Math.round(y) + index * 977.3,
            );
          }
          y += STEP / length;
        }
      });
    }

    // Certificates run beside the line first, as two thin threads.
    for (const { color, branch } of strands) {
      if (!branch || branch.to < top || branch.from > bottom) continue;
      context.fillStyle = color;
      const { from, to, side, bend } = branch;
      const sideAt = (y: number) =>
        side * smooth(within(y, [from, from + bend])) * smooth(within(to - y, [0, bend]));
      for (let y = Math.max(from, top); y < Math.min(to, bottom); ) {
        const slope = (sideAt(y + 1) - sideAt(y - 1)) / 2;
        const length = Math.hypot(1, slope);
        const angle = (y / 84) * Math.PI * 2 - time * TURN_SPEED * 2;
        const apart = 4.5 * (unit < 1 ? 0.7 : 1) * Math.min(1, Math.abs(sideAt(y)) / 30);
        for (const half of [0, Math.PI]) {
          const out = Math.sin(angle + half) * apart;
          place(
            mainX + sideAt(y) + out / length,
            y - (out * slope) / length,
            Math.cos(angle + half),
            Math.round(y) + from + half * 31,
          );
        }
        y += STEP / length;
      }
    }

    for (const mark of marks) {
      if (mark.y > tileTop - 60 && mark.y < tileTop + tileHeight + 60) drawMark(mark);
    }
    // The end of the line, where it is being written right now.
    if (drawnTo > start && drawnTo < end.y) {
      glow({ x: xAt(drawnTo), y: drawnTo }, 60 * unit, PALETTE.bone, 0.26);
    }
    context.restore();
    context.globalAlpha = 1;
  };

  const tick = (now: number) => {
    rafId = 0;
    const seconds = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (!line) return;
    moveTile();
    const isStill = still.matches;
    const drawnTo = isStill
      ? Infinity
      : window.innerHeight * DRAWN_TO - root.getBoundingClientRect().top;
    if (!isStill) time += seconds;
    for (const mark of line.marks) {
      const wanted = mark.y <= drawnTo ? 1 : 0;
      mark.shown = isStill
        ? 1
        : mark.shown + (wanted - mark.shown) * (1 - Math.exp(-9 * seconds));
    }
    for (const { element, top } of stops) {
      element.toggleAttribute("data-off", top > drawnTo);
    }
    draw(drawnTo);
    if (isOnScreen && !isStill) rafId = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (rafId !== 0) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const resizeObserver = new ResizeObserver(() => {
    measure();
    wake();
  });
  resizeObserver.observe(root);
  const screenObserver = new IntersectionObserver((entries) => {
    // Several entries can arrive at once. The last is current.
    isOnScreen = entries[entries.length - 1].isIntersecting;
    if (isOnScreen) wake();
  });
  screenObserver.observe(root);
  // Without movement there are no frames of its own, so scrolling draws them.
  window.addEventListener("scroll", wake, { passive: true });
  still.addEventListener("change", wake);

  return {
    dispose() {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      screenObserver.disconnect();
      window.removeEventListener("scroll", wake);
      still.removeEventListener("change", wake);
      for (const { element } of stops) element.removeAttribute("data-off");
    },
  };
}
