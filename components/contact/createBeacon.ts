import { LIGHT, type Rgb } from "@/lib/dots/pen";
import { createQualityGuard } from "@/lib/dots/quality";
import { createDotRenderer } from "@/lib/dots/renderer";
import { BEACON_SHADER, buildBeacon, PORT, WAVE_REACH } from "./beacon";

const MAX_DPR = 1.75;
/** Without power it still listens, in the violet of hydrogen. */
const IDLE_COLOR = LIGHT.violet;
const IDLE_POWER = 0.16;

export interface Beacon {
  /** Sends in a colour, or only listens with null. */
  power: (color: Rgb | null) => void;
  dispose: () => void;
}

/**
 * Runs the transmitter in Contact. Box is its place in the page: the ports are
 * at the top and the bottom of it, and the canvas is larger for the waves.
 * Returns null when the browser has no WebGL.
 */
export function createBeacon(canvas: HTMLCanvasElement, box: HTMLElement): Beacon | null {
  const renderer = createDotRenderer(canvas, {
    vertexShader: BEACON_SHADER,
    attributes: buildBeacon(box.clientHeight < 260 ? 0.6 : 1),
  });
  if (!renderer) return null;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let size = { width: 1, height: 1, scale: 1, pixelRatio: 1 };
  let wanted: Rgb | null = null;
  const color: [number, number, number] = [...IDLE_COLOR];
  let strength = IDLE_POWER;
  let time = 0;
  let wave = 0;
  let lastFrame = 0;
  let rafId = 0;
  let isOnScreen = false;

  const measure = () => {
    const scale = box.clientHeight / 2 / PORT;
    const side = scale * WAVE_REACH * 2.1;
    canvas.style.width = `${side}px`;
    canvas.style.height = `${side}px`;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DPR) * quality.level;
    size = { width: side, height: side, scale, pixelRatio };
    renderer.resize(side, side, pixelRatio);
  };
  const quality = createQualityGuard(() => measure());

  const draw = () =>
    renderer.draw({
      uSize: [size.width, size.height],
      uView: [Math.sin(time * 0.21) * 0.25, 0],
      uColor: color,
      uScale: size.scale,
      uTime: time,
      uWave: wave,
      uPower: strength,
      uPixelRatio: size.pixelRatio,
      uDotSize: Math.min(Math.max(size.scale / 150, 0.75), 1.15),
    });

  const tick = (now: number) => {
    rafId = 0;
    const elapsed = now - lastFrame;
    lastFrame = now;
    quality.measure(elapsed);
    const seconds = Math.min(elapsed / 1000, 0.05);
    const follow = still.matches ? 1 : 1 - Math.exp(-5 * seconds);
    const target = wanted ?? IDLE_COLOR;
    color.forEach((value, i) => (color[i] = value + (target[i] - value) * follow));
    strength += ((wanted ? 1 : IDLE_POWER) - strength) * follow;
    if (!still.matches) {
      time += seconds * (0.5 + 0.9 * strength);
      wave += seconds * (0.1 + 0.24 * strength);
    }
    draw();
    if (isOnScreen && !still.matches) rafId = requestAnimationFrame(tick);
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
  resizeObserver.observe(box);
  const screenObserver = new IntersectionObserver((entries) => {
    // Several entries can arrive at once. The last is current.
    isOnScreen = entries[entries.length - 1].isIntersecting;
    if (isOnScreen) wake();
  });
  screenObserver.observe(canvas);
  still.addEventListener("change", wake);
  measure();

  return {
    power(next) {
      wanted = next;
      wake();
    },
    dispose() {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      screenObserver.disconnect();
      still.removeEventListener("change", wake);
      renderer.dispose();
    },
  };
}
