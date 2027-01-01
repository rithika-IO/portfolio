import { smooth, within } from "@/components/system-map/timeline";
import { PALETTE, type Accent } from "@/lib/theme";

/** Distance between the dots of a level and of a beam, in pixels. */
const LEVEL_STEP = 3;
const BEAM_STEP = 2.4;
/** Pixels per second that the light in a beam travels. */
const LIGHT_SPEED = 240;
/** Seconds after a skill is chosen: the electron jumps first, then it shines. */
const SHINE = [0.16, 0.5] as const;
/** How far along its new level an electron lights it up. */
const GLOW = 150;

export interface Beam {
  skill: string;
  project: string;
  color: Accent;
}

export interface LevelsCanvas {
  show: (beams: readonly Beam[]) => void;
  dispose: () => void;
}

interface Point {
  x: number;
  y: number;
}

/** Repeatable pseudo random number in 0..1, so still dots stay still. */
function noise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * Draws the energy levels behind the skills, and the light that connects a
 * skill with its projects. It finds its places through data attributes:
 * [data-level-line] from top to bottom, [data-electron] inside [data-home] for
 * the skills, [data-project-port], and [data-ruler] for the real spacing.
 */
export function createLevelsCanvas(
  canvas: HTMLCanvasElement,
  panel: HTMLElement,
): LevelsCanvas | null {
  const context = canvas.getContext("2d");
  if (!context) return null;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let beams: readonly Beam[] = [];
  let shownAt = 0;
  let rafId = 0;

  const middleOf = (element: Element): Point => {
    const origin = panel.getBoundingClientRect();
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left - origin.left + width / 2, y: top - origin.top + height / 2 };
  };
  const find = (attribute: string, name: string) =>
    panel.querySelector(`[${attribute}="${CSS.escape(name)}"]`);
  const linesIn = () => [
    ...panel.querySelectorAll<HTMLElement>("[data-level-line]"),
  ];

  const measure = () => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(panel.clientWidth * pixelRatio);
    canvas.height = Math.round(panel.clientHeight * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    // An electron jumps to the level above its own, however far that is.
    const heights = linesIn().map((line) => middleOf(line).y);
    for (const home of panel.querySelectorAll<HTMLElement>("[data-home]")) {
      const { y } = middleOf(home);
      const above = heights.findLast((height) => height < y) ?? y;
      home.style.setProperty("--jump", `${above - y}px`);
    }
    draw(performance.now());
  };

  const dot = (x: number, y: number, size: number, alpha: number) => {
    context.globalAlpha = alpha;
    context.fillRect(x - size / 2, y - size / 2, size, size);
  };

  /**
   * On the left the levels have their real spacing: the energy of level n is
   * 1 - 1 / n² of what it takes to free the electron. From there they fan out
   * to the rows of skills, which need equal room.
   */
  const drawLevels = (electrons: readonly (Point & { color: string })[]) => {
    const lines = linesIn();
    if (lines.length === 0) return;
    const rows = lines.map((line) => middleOf(line).y);
    const top = rows[0];
    const bottom = rows[rows.length - 1];
    const ruler = panel.querySelector<HTMLElement>("[data-ruler]");
    const rulerWidth = ruler?.clientWidth ?? 0;
    const first = lines[0].getBoundingClientRect();
    const start = first.left - panel.getBoundingClientRect().left;
    const end = start + first.width;

    rows.forEach((row, index) => {
      const n = rows.length - index;
      const isFree = index === 0;
      const energy = isFree ? 1 : 1 - 1 / n ** 2;
      const real = bottom - (bottom - top) * energy;
      const glowing = electrons.filter(({ y }) => Math.abs(y - row) < 6);

      const heightAt = (x: number) =>
        rulerWidth > 0
          ? real + (row - real) * smooth(within(x, [rulerWidth * 0.35, start]))
          : row;

      let x = rulerWidth > 0 ? 0 : start;
      for (let step = 0; x < end; step++) {
        const y = heightAt(x);
        // Equal distances along the line, also where it is steep.
        x += LEVEL_STEP / Math.hypot(1, heightAt(x + 1) - y);
        const seed = index * 977 + step;
        // The top level is the edge of the atom, so it is drawn thinner.
        if (isFree && noise(seed + 5) < 0.45) continue;
        context.fillStyle = PALETTE.brass;
        let alpha = 0.32 + 0.55 * noise(seed);
        for (const electron of glowing) {
          const near = 1 - Math.abs(electron.x - x) / GLOW;
          if (near <= 0) continue;
          context.fillStyle = electron.color;
          alpha = Math.max(alpha, near * (0.5 + 0.5 * noise(seed + 2)));
        }
        dot(
          x + (noise(seed + 1) - 0.5) * LEVEL_STEP,
          y + (noise(seed + 3) - 0.5) * 1.6,
          1.5,
          alpha,
        );
      }
    });
  };

  /** Light travels in a straight line, as a stream of dots. */
  const drawBeam = (from: Point, to: Point, reach: number, time: number, seed: number) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length === 0) return;
    const count = Math.floor(length / BEAM_STEP);
    const sideX = -(to.y - from.y) / length;
    const sideY = (to.x - from.x) / length;
    for (let i = 0; i < count; i++) {
      const chance = noise(seed + i);
      const along = ((i + chance) / count + (time * LIGHT_SPEED) / length) % 1;
      if (along > reach) continue;
      const aside = (noise(seed + i + 0.5) - 0.5) * 3.4;
      dot(
        from.x + (to.x - from.x) * along + sideX * aside,
        from.y + (to.y - from.y) * along + sideY * aside,
        1.2 + 0.9 * chance,
        0.35 + 0.6 * noise(seed + i + 0.25),
      );
    }
  };

  const draw = (now: number) => {
    context.clearRect(0, 0, panel.clientWidth, panel.clientHeight);
    const age = still.matches ? 10 : (now - shownAt) / 1000;
    const time = still.matches ? 0 : now / 1000;

    const shown = beams.flatMap(({ skill, project, color }) => {
      const electron = find("data-electron", skill);
      const home = find("data-home", skill);
      if (!electron || !home) return [];
      const port = find("data-project-port", project);
      const isVisible = port instanceof HTMLElement && port.offsetWidth > 0;
      return [
        {
          color: PALETTE[color],
          at: middleOf(electron),
          home: middleOf(home),
          port: isVisible ? middleOf(port) : null,
        },
      ];
    });
    drawLevels(shown.map(({ at, color }) => ({ ...at, color })));

    const reach = smooth(within(age, SHINE));
    shown.forEach(({ at, home, port, color }, index) => {
      context.fillStyle = color;
      // The path of the jump.
      for (let y = at.y; y < home.y; y += 5) dot(at.x, y, 1.5, 0.55);
      if (port && reach > 0) drawBeam(at, port, reach, time, index * 631);
    });
    context.globalAlpha = 1;
  };

  // Runs only while there is light to draw.
  const tick = (now: number) => {
    draw(now);
    rafId = beams.length > 0 ? requestAnimationFrame(tick) : 0;
  };

  const observer = new ResizeObserver(measure);
  observer.observe(panel);
  let isActive = true;
  // Fonts can move every name without resizing the panel.
  document.fonts.ready.then(() => {
    if (isActive) measure();
  });

  return {
    show(next) {
      beams = next;
      shownAt = performance.now();
      if (rafId === 0) rafId = requestAnimationFrame(tick);
    },
    dispose() {
      isActive = false;
      observer.disconnect();
      if (rafId !== 0) cancelAnimationFrame(rafId);
    },
  };
}
