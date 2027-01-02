import type { Rgb } from "@/lib/dots/pen";
import { createQualityGuard } from "@/lib/dots/quality";
import { createDotRenderer } from "@/lib/dots/renderer";
import { FIGURE_SHADER, loadFigures, type FigureSet } from "./figureDots";

const MAX_DPR = 1.75;
/** How far the figures follow the pointer, in radians. */
const LOOK_X = 0.2;
const LOOK_Y = 0.08;
/** Higher reacts faster. */
const FOLLOW = 4;

/** Where the figures stand inside the canvas, in pixels. */
export interface FigurePlan {
  x: number;
  y: number;
  /** Pixels for one unit of the sculpture. A bust is about three units high. */
  scale: number;
  /** For a set of several figures, with the steps to the next one. */
  grid?: { columns: number; stepX: number; stepY: number };
}

interface FigureOptions {
  set: FigureSet;
  plan: () => FigurePlan;
  /** Where the lamp hangs, in the units of the sculpture. */
  lampAt?: Rgb;
  /** Lights the figure only from behind, so it is a dark shape with an edge. */
  isBacklit?: boolean;
  /** Called once the figures are ready to be seen. */
  onReady: () => void;
  onFailure: () => void;
}

export interface Figures {
  /** Lights up one figure of a set, or one part of a figure, or none. */
  focus: (part: number | null, color?: Rgb) => void;
  /** Turns on the lamp in front of the figure, or off with null. */
  lamp: (color: Rgb | null) => void;
  dispose: () => void;
}

const DARK: Rgb = [0, 0, 0];

/**
 * Draws sculptures made of dots. They arrive while the page scrolls to them,
 * and then follow the pointer a little. Without motion they stand still.
 */
export function createFigures(
  canvas: HTMLCanvasElement,
  { set, plan, lampAt = [0, 0, 1], isBacklit = false, onReady, onFailure }: FigureOptions,
): Figures {
  const controller = new AbortController();
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let renderer: ReturnType<typeof createDotRenderer> = null;
  let spot: FigurePlan = { x: 0, y: 0, scale: 1 };
  let width = 1;
  let height = 1;
  let pixelRatio = 1;
  let time = 0;
  let lastFrame = 0;
  let rafId = 0;
  let isOnScreen = false;
  const view: [number, number] = [0, 0];
  const aim = [0, 0];
  const focus: [number, number] = [0, 0];
  let wantedFocus = 0;
  let focusColor: Rgb = DARK;
  const lamp: [number, number, number] = [0, 0, 0];
  let wantedLamp: Rgb = DARK;

  const measure = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    spot = plan();
    pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DPR) * quality.level;
    renderer?.resize(width, height, pixelRatio);
  };
  const quality = createQualityGuard(() => measure());

  const draw = () => {
    const { x, y, scale, grid } = spot;
    const seen = window.innerHeight - canvas.getBoundingClientRect().top;
    renderer?.draw(
      {
        uSize: [width, height],
        uGrid: [x, y, grid?.stepX ?? 0, grid?.stepY ?? 0],
        uColumns: grid?.columns ?? 0,
        uScale: scale,
        uTurn: view,
        uTime: time,
        uArrival: [still.matches ? 1e6 : seen, window.innerHeight * 0.32],
        uPixelRatio: pixelRatio,
        uDotSize: Math.min(Math.max(scale / 125, 1.2), 2),
        uFocus: focus,
        uFocusColor: focusColor,
        uLamp: lamp,
        uLampAt: lampAt,
        uBacklit: isBacklit ? 1 : 0,
      },
      quality.share,
    );
  };

  const tick = (now: number) => {
    rafId = 0;
    const elapsed = now - lastFrame;
    lastFrame = now;
    const isStill = still.matches;
    if (!isStill) quality.measure(elapsed);
    const seconds = Math.min(elapsed / 1000, 0.05);
    const follow = isStill ? 1 : 1 - Math.exp(-FOLLOW * seconds);
    if (!isStill) {
      time += seconds;
      view[0] += (aim[0] - view[0]) * follow * 0.5;
      view[1] += (aim[1] - view[1]) * follow * 0.5;
    }
    focus[1] += (wantedFocus - focus[1]) * follow;
    for (let i = 0; i < 3; i++) lamp[i] += (wantedLamp[i] - lamp[i]) * follow;
    draw();
    if (isOnScreen && !isStill) rafId = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (rafId !== 0 || !renderer) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    aim[0] = (event.clientX / window.innerWidth - 0.5) * 2 * LOOK_X;
    aim[1] = (event.clientY / window.innerHeight - 0.5) * 2 * LOOK_Y;
  };
  const handleLost = (event: Event) => {
    event.preventDefault();
    onFailure();
  };

  const resizeObserver = new ResizeObserver(() => {
    measure();
    wake();
  });
  const screenObserver = new IntersectionObserver((entries) => {
    // Several entries can arrive at once. The last is current.
    isOnScreen = entries[entries.length - 1].isIntersecting;
    if (isOnScreen) wake();
  });

  loadFigures(set, controller.signal)
    .then((attributes) => {
      if (controller.signal.aborted) return;
      renderer = createDotRenderer(canvas, {
        vertexShader: FIGURE_SHADER,
        attributes,
      });
      if (!renderer) {
        onFailure();
        return;
      }
      resizeObserver.observe(canvas);
      screenObserver.observe(canvas);
      window.addEventListener("pointermove", handleMove, { passive: true });
      canvas.addEventListener("webglcontextlost", handleLost);
      still.addEventListener("change", wake);
      measure();
      onReady();
      wake();
    })
    .catch((error: unknown) => {
      if (!controller.signal.aborted) {
        console.warn(error);
        onFailure();
      }
    });

  return {
    focus(part, color = DARK) {
      wantedFocus = part === null ? 0 : 1;
      if (part !== null) {
        if (part !== focus[0]) focus[1] = 0;
        focus[0] = part;
        focusColor = color;
      }
      wake();
    },
    lamp(color) {
      wantedLamp = color ?? DARK;
      wake();
    },
    dispose() {
      controller.abort();
      if (rafId !== 0) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      screenObserver.disconnect();
      window.removeEventListener("pointermove", handleMove);
      canvas.removeEventListener("webglcontextlost", handleLost);
      still.removeEventListener("change", wake);
      renderer?.dispose();
    },
  };
}
