"use client";

import { useEffect, useRef } from "react";
import type { TestSuite } from "@/content/tests";

/** One colour per suite, in order. */
const SUITE_COLORS = [
  "bg-sticker-green",
  "bg-sticker-teal",
  "bg-sticker-yellow",
  "bg-sticker-pink",
  "bg-sticker-orange",
] as const;

interface TestWallProps {
  suites: readonly TestSuite[];
}

/**
 * One square per automated test. The squares switch on with the scroll. They
 * are on by default, so the wall is complete without JavaScript and for
 * visitors who prefer less motion.
 */
export default function TestWall({ suites }: TestWallProps) {
  const wallRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const total = suites.reduce((sum, { tests }) => sum + tests.length, 0);

  useEffect(() => {
    const wall = wallRef.current;
    const count = countRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!wall || !count) return;

    const squares = Array.from(wall.children);
    let shown = squares.length;
    let rafId = 0;

    const show = (next: number) => {
      // Only touch the squares between the old and the new count.
      for (let i = Math.min(shown, next); i < Math.max(shown, next); i++) {
        squares[i].toggleAttribute("data-off", i >= next);
      }
      shown = next;
      count.textContent = String(next);
    };

    const update = () => {
      rafId = 0;
      const { top, height } = wall.getBoundingClientRect();
      // Complete a little before the last row has scrolled in.
      const passed = (window.innerHeight * 0.9 - top) / (height * 0.85);
      const share = motion.matches ? 1 : Math.min(Math.max(passed, 0), 1);
      const next = Math.round(share * squares.length);
      if (next !== shown) show(next);
    };

    const schedule = () => {
      if (rafId === 0) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) cancelAnimationFrame(rafId);
      show(squares.length);
    };
  }, []);

  return (
    <div>
      <p className="flex items-end gap-4 text-cream" aria-hidden="true">
        <span
          ref={countRef}
          className="font-display text-[clamp(5rem,10vw,9rem)] leading-[0.8] tabular-nums"
        >
          {total}
        </span>
        <span className="text-lg leading-tight md:text-xl">
          automated
          <br />
          tests
        </span>
      </p>

      <div
        ref={wallRef}
        aria-hidden="true"
        className="mt-8 grid grid-cols-21 gap-0.5 md:grid-cols-31 md:gap-1"
      >
        {suites.flatMap(({ project, tests }, suite) =>
          tests.map((name, index) => (
            <span
              key={`${project}-${index}`}
              data-cursor={name}
              className={`aspect-square rounded-[2px] transition-colors duration-300 hover:bg-cream data-off:bg-charcoal ${SUITE_COLORS[suite]}`}
            />
          )),
        )}
      </div>

      <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-base text-cream">
        {suites.map(({ project, tests }, suite) => (
          <li key={project} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`size-3.5 rounded-[2px] ${SUITE_COLORS[suite]}`}
            />
            {tests.length} in {project}
          </li>
        ))}
      </ul>
    </div>
  );
}
