"use client";

import { useEffect, useRef } from "react";
import { createQualityGuard } from "@/lib/dots/quality";
import { createDotRenderer } from "@/lib/dots/renderer";
import { buildGalaxy, GALAXY_SHADER } from "./galaxy";
import { HALO, placeHuman } from "./placeHuman";

const MAX_DPR = 1.75;
const PHONE = 768;
/** Part of the scroll through the footer in which the stars come on. */
const FIRST_ON = 0.25;
const LAST_ON = 0.97;

/**
 * Fills the dark footer with a galaxy. Its stars come on while the visitor
 * scrolls to the end of the page, from the middle to the ends of the arms.
 * Visitors who prefer less motion see all of them, standing still.
 */
export default function FooterGalaxy() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = canvas?.parentElement;
    const words = footer?.querySelector("[data-words]");
    if (!canvas || !footer || !words) return;

    let stop: (() => void) | undefined;
    const start = () => {
      const renderer = createDotRenderer(canvas, {
        vertexShader: GALAXY_SHADER,
        attributes: buildGalaxy(footer.clientWidth < PHONE ? 0.5 : 1),
      });
      if (!renderer) return;

      const still = window.matchMedia("(prefers-reduced-motion: reduce)");
      let width = 1;
      let height = 1;
      let pixelRatio = 1;
      let wordsBox: readonly number[] = [0, 0, 1, 1];
      let human: readonly [number, number, number] = [0, 0, 1];
      let lit = 0;
      let time = 0;
      let lastFrame = 0;
      let rafId = 0;
      let isOnScreen = false;
      const eye = [0, 0];
      const aim = [0, 0];

      const measure = () => {
        const origin = footer.getBoundingClientRect();
        const box = words.getBoundingClientRect();
        width = origin.width;
        height = origin.height;
        wordsBox = [
          box.left - origin.left + box.width / 2,
          box.top - origin.top + box.height / 2,
          box.width / 2 + 20,
          box.height / 2 + 10,
        ];
        const { x, y, scale } = placeHuman(footer);
        human = [x, y, scale];
        pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DPR) * quality.level;
        renderer.resize(width, height, pixelRatio);
      };
      const quality = createQualityGuard(() => measure());

      const tick = (now: number) => {
        rafId = 0;
        const elapsed = now - lastFrame;
        lastFrame = now;
        quality.measure(elapsed);
        const seconds = Math.min(elapsed / 1000, 0.05);
        const passed = (window.innerHeight - footer.getBoundingClientRect().top) / height;
        const wanted = still.matches
          ? 1
          : Math.min(Math.max((passed - FIRST_ON) / (LAST_ON - FIRST_ON), 0), 1);
        const follow = still.matches ? 1 : 1 - Math.exp(-6 * seconds);
        lit += (wanted - lit) * follow;
        if (!still.matches) time += seconds;
        for (const axis of [0, 1]) eye[axis] += (aim[axis] - eye[axis]) * follow * 0.4;
        renderer.draw(
          {
            uSize: [width, height],
            // Its bright middle is a halo around the head of the last human.
            uMiddle: [human[0], human[1] - HALO * human[2]],
            uEye: eye,
            uWords: wordsBox,
            uHuman: human,
            uScale: Math.max(width * 0.5, height * 0.52),
            uTime: time,
            // A little above 1, so the last flash fades out.
            uLit: lit * 1.16,
            uPixelRatio: pixelRatio,
            uDotSize: Math.min(Math.max(width / 1300, 0.85), 1.3),
          },
          quality.share,
        );
        if (isOnScreen && !still.matches) rafId = requestAnimationFrame(tick);
      };
      const wake = () => {
        if (rafId !== 0) return;
        lastFrame = performance.now();
        rafId = requestAnimationFrame(tick);
      };
      const handleMove = ({ pointerType, clientX, clientY }: PointerEvent) => {
        if (pointerType !== "mouse" || still.matches) return;
        aim[0] = (clientX / window.innerWidth - 0.5) * 0.1;
        aim[1] = (clientY / window.innerHeight - 0.5) * 0.16;
      };

      const resizeObserver = new ResizeObserver(() => {
        measure();
        wake();
      });
      resizeObserver.observe(footer);
      const screenObserver = new IntersectionObserver((entries) => {
        // Several entries can arrive at once. The last is current.
        isOnScreen = entries[entries.length - 1].isIntersecting;
        if (isOnScreen) wake();
      });
      screenObserver.observe(footer);
      still.addEventListener("change", wake);
      footer.addEventListener("pointermove", handleMove);
      stop = () => {
        if (rafId !== 0) cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        screenObserver.disconnect();
        still.removeEventListener("change", wake);
        footer.removeEventListener("pointermove", handleMove);
        renderer.dispose();
      };
    };

    // Built shortly before it is needed, so the page itself loads faster.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { rootMargin: "80% 0px" },
    );
    observer.observe(footer);
    return () => {
      observer.disconnect();
      stop?.();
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
