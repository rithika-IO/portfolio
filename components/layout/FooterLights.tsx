"use client";

import { useEffect, useRef } from "react";

/** Distance between two lights, in pixels. */
const PITCH_X = 26;
const PITCH_Y = 18;
/** Free space around the words, in pixels. */
const MARGIN = 28;
/** Part of the scroll through the footer in which the lights come on. */
const FIRST_ON = 0.4;
const LAST_ON = 0.96;

/** The same colours as the lights in the server room. */
const COLOR_TOKENS = [
  "--color-coral",
  "--color-coral",
  "--color-sticker-teal",
  "--color-sticker-yellow",
  "--color-sticker-green",
];

interface Light {
  x: number;
  y: number;
  width: number;
  color: string;
  /** Scroll progress at which the light comes on. */
  onAt: number;
}

/** Repeatable pseudo random number in 0..1, so every visit looks the same. */
function noise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * Fills the dark footer with server lights that come on while the visitor
 * scrolls to the end of the page. They start next to the words and spread to
 * the edges. Visitors who prefer less motion see all of them from the start.
 */
export default function FooterLights() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !footer || !context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const styles = getComputedStyle(document.documentElement);
    const colors = COLOR_TOKENS.map((token) => styles.getPropertyValue(token));
    let lights: Light[] = [];
    let shown = -1;
    let rafId = 0;

    const draw = () => {
      rafId = 0;
      const { top, height } = footer.getBoundingClientRect();
      const progress = motion.matches
        ? 1
        : Math.min(Math.max((window.innerHeight - top) / height, 0), 1);
      if (progress === shown) return;
      shown = progress;
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const { x, y, width, color, onAt } of lights) {
        if (progress < onAt) continue;
        // Not all at full strength, or it would look like a pattern.
        context.globalAlpha = 0.45 + noise(x + y) * 0.55;
        context.fillStyle = color;
        context.fillRect(x, y, width, 4);
      }
    };

    const place = () => {
      const origin = footer.getBoundingClientRect();
      const words = Array.from(
        footer.querySelectorAll("[data-keep-clear]"),
        (element) => element.getBoundingClientRect(),
      );
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = origin.width * scale;
      canvas.height = origin.height * scale;
      context.scale(scale, scale);

      const middleX = origin.width / 2;
      const middleY = origin.height / 2;
      const farthest = Math.hypot(middleX, middleY);
      lights = [];
      for (let y = PITCH_Y; y < origin.height - 8; y += PITCH_Y) {
        for (let x = PITCH_X / 2; x < origin.width - 12; x += PITCH_X) {
          const isNearWords = words.some(
            ({ left, right, top, bottom }) =>
              x > left - origin.left - MARGIN &&
              x < right - origin.left + MARGIN &&
              y > top - origin.top - MARGIN &&
              y < bottom - origin.top + MARGIN,
          );
          const seed = x * 0.37 + y * 1.71;
          // Real racks have gaps.
          if (isNearWords || noise(seed) < 0.12) continue;
          const distance = Math.hypot(x - middleX, y - middleY) / farthest;
          const order = distance * 0.75 + noise(seed + 0.5) * 0.25;
          lights.push({
            x,
            y,
            width: noise(seed + 0.25) > 0.8 ? 14 : 6,
            color: colors[Math.floor(noise(seed + 0.75) * colors.length)],
            onAt: FIRST_ON + (LAST_ON - FIRST_ON) * order,
          });
        }
      }
      shown = -1;
      draw();
    };

    const schedule = () => {
      if (rafId === 0) rafId = requestAnimationFrame(draw);
    };

    const observer = new ResizeObserver(place);
    observer.observe(footer);
    window.addEventListener("scroll", schedule, { passive: true });
    motion.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      motion.removeEventListener("change", schedule);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
