import type { Rgb } from "@/lib/dots/pen";
import { createQualityGuard } from "@/lib/dots/quality";
import { createDotRenderer } from "@/lib/dots/renderer";
import {
  buildSwarm,
  LAST_FLASH,
  LOCKING,
  placeAt,
  placeLights,
  STAR_RADIUS,
  SWARM_SHADER,
} from "./swarm";

/** Higher follows the scrollbar more tightly. */
const DAMPING = 7;
/** How far the view follows the pointer, in radians. */
const LOOK = 0.1;
const TILT = 0.68;
const PHONE = 640;
/** Distance in pixels at which the pointer finds a light. */
const REACH = 16;
const MAX_DPR = 1.75;

interface SwarmOptions {
  /** Tests per suite, and one colour for each suite. */
  sizes: readonly number[];
  colors: readonly Rgb[];
  /** Called when the number of lights that are locked changes. */
  onCount: (count: number) => void;
  /** Called with the number of the light under the pointer, or null. */
  onHover: (light: number | null) => void;
  onFailure: () => void;
}

export interface Swarm {
  /** Shows the lights of one suite, or of all with null. */
  choose: (suite: number | null) => void;
  dispose: () => void;
}

/**
 * Runs the swarm of lights. Returns null when the browser has no WebGL. For
 * visitors who prefer less motion it draws a still, with every light locked.
 */
export function createSwarm(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  { sizes, colors, onCount, onHover, onFailure }: SwarmOptions,
): Swarm | null {
  const lights = placeLights(sizes);
  const total = lights.length;
  const isSmall = stage.clientWidth < PHONE;
  const renderer = createDotRenderer(canvas, {
    vertexShader: SWARM_SHADER,
    attributes: buildSwarm(sizes, colors, isSmall ? 0.6 : 1),
  });
  if (!renderer) return null;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const everything = [0, total];
  let chosen = everything;
  let width = 1;
  let height = 1;
  let scale = 1;
  let pixelRatio = 1;
  /** How far the lights are locked, 0..1. */
  let share = 0;
  let shownCount = -1;
  let time = 0;
  let speed = 1;
  let hovered: number | null = null;
  /** Where the visitor looks from, and where the pointer wants it to be. */
  const view: [number, number] = [TILT, 0];
  const aim = [0, 0];
  let lastFrame = 0;
  let rafId = 0;
  let isOnScreen = false;

  const measure = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    // The stage is smaller than the canvas, which leaves room for the glow.
    const { left } = stage.getBoundingClientRect();
    const middle = left + stage.clientWidth / 2;
    scale = Math.min(
      stage.clientWidth * 0.455,
      stage.clientHeight * 0.6,
      // The ring around the lights stays inside the window.
      (document.documentElement.clientWidth - middle) / 1.17,
    );
    pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DPR) * quality.level;
    renderer.resize(width, height, pixelRatio);
  };
  const quality = createQualityGuard(() => measure());

  const readShare = () => {
    const { top, height: size } = stage.getBoundingClientRect();
    const passed = (window.innerHeight * 0.82 - top) / (size * 0.84);
    return Math.min(Math.max(passed, 0), 1);
  };

  const draw = () => {
    const locked = share * (total + LOCKING + LAST_FLASH);
    const count = Math.min(Math.max(Math.floor(locked - LOCKING), 0), total);
    if (count !== shownCount) {
      shownCount = count;
      onCount(count);
    }
    renderer.draw({
      uSize: [width, height],
      uView: view,
      uChosen: chosen,
      uScale: scale,
      uTime: time,
      uLocked: locked,
      uHover: hovered ?? -9,
      uPixelRatio: pixelRatio,
      uDotSize: Math.min(Math.max(scale / 300, 0.72), 1.25),
      // The star gets brighter while its swarm fills up.
      uPower: 0.7 + 0.3 * share,
    });
  };

  const tick = (now: number) => {
    rafId = 0;
    const elapsed = now - lastFrame;
    lastFrame = now;
    if (motion.matches) {
      share = 1;
      draw();
      return;
    }
    quality.measure(elapsed);
    const seconds = Math.min(elapsed / 1000, 0.05);
    const follow = 1 - Math.exp(-DAMPING * seconds);
    const target = readShare();
    share += (target - share) * follow;
    if (Math.abs(target - share) < 0.0005) share = target;
    // Everything stands still while the visitor points at a light.
    speed += ((hovered === null ? 1 : 0) - speed) * follow;
    time += seconds * speed;
    view[0] += (TILT + aim[1] - view[0]) * follow * 0.4 * speed;
    view[1] += (aim[0] - view[1]) * follow * 0.4 * speed;
    draw();
    if (isOnScreen) rafId = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (rafId !== 0) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const setHovered = (next: number | null) => {
    if (next === hovered) return;
    hovered = next;
    onHover(next);
    wake();
  };

  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left - width / 2;
    const y = event.clientY - box.top - height / 2;
    aim[0] = (x / width) * 2 * LOOK;
    aim[1] = (y / height) * 2 * LOOK;

    const locked = share * (total + LOCKING + LAST_FLASH);
    let nearest: number | null = null;
    let best = REACH;
    lights.forEach((light, index) => {
      if (index + LOCKING > locked) return;
      if (index < chosen[0] || index >= chosen[1]) return;
      const [lightX, lightY, lightZ] = placeAt(light, time, view);
      if (lightZ < 0 && Math.hypot(lightX, lightY) < STAR_RADIUS) return;
      const distance = Math.hypot(lightX * scale - x, -lightY * scale - y);
      if (distance >= best) return;
      best = distance;
      nearest = index;
    });
    setHovered(nearest);
  };
  const handleLeave = () => {
    aim[0] = 0;
    aim[1] = 0;
    setHovered(null);
  };
  const handleLost = (event: Event) => {
    event.preventDefault();
    onFailure();
  };

  const resizeObserver = new ResizeObserver(() => {
    measure();
    wake();
  });
  resizeObserver.observe(canvas);
  const screenObserver = new IntersectionObserver((entries) => {
    // Several entries can arrive at once. The last is current.
    isOnScreen = entries[entries.length - 1].isIntersecting;
    if (isOnScreen) wake();
  });
  screenObserver.observe(canvas);
  motion.addEventListener("change", wake);
  stage.addEventListener("pointermove", handleMove);
  stage.addEventListener("pointerleave", handleLeave);
  canvas.addEventListener("webglcontextlost", handleLost);
  measure();
  // Someone who starts below this section should not see it fill up again.
  share = readShare();
  wake();

  return {
    choose(suite) {
      const from = sizes.slice(0, suite ?? 0).reduce((sum, size) => sum + size, 0);
      chosen = suite === null ? everything : [from, from + sizes[suite]];
      wake();
    },
    dispose() {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      screenObserver.disconnect();
      motion.removeEventListener("change", wake);
      stage.removeEventListener("pointermove", handleMove);
      stage.removeEventListener("pointerleave", handleLeave);
      canvas.removeEventListener("webglcontextlost", handleLost);
      renderer.dispose();
    },
  };
}
