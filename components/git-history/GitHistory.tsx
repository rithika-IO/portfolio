"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** How far down the window the lines are drawn, from 0 to 1. */
const DRAWN_TO = 0.72;

/**
 * Draws the history while the visitor scrolls. Time runs down the page, so
 * showing the lines above one height is the same as drawing them. Everything
 * is visible by default, so the history is complete without JavaScript and for
 * visitors who prefer less motion.
 *
 * [data-lane] elements get `--drawn`, the visible height of their lines.
 * [data-reach] elements get `data-off` until the lines arrive at their top.
 */
export default function GitHistory({ children }: { children: ReactNode }) {
  const historyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const history = historyRef.current;
    if (!history) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lanes = Array.from(
      history.querySelectorAll<HTMLElement>("[data-lane]"),
    );
    const stops = Array.from(
      history.querySelectorAll<HTMLElement>("[data-reach]"),
    );
    let rafId = 0;

    const showAll = () => {
      lanes.forEach((lane) => lane.style.removeProperty("--drawn"));
      stops.forEach((stop) => stop.removeAttribute("data-off"));
    };

    const update = () => {
      rafId = 0;
      if (motion.matches) {
        showAll();
        return;
      }
      const end = window.innerHeight * DRAWN_TO;
      // Read every position first, so writing cannot force a new layout.
      const drawn = lanes.map((lane) => {
        // One pixel more than the row, so no gap shows between two rows.
        const { top, height } = lane.getBoundingClientRect();
        return Math.min(Math.max(end - top, 0), height + 1);
      });
      const isOff = stops.map((stop) => stop.getBoundingClientRect().top > end);
      lanes.forEach((lane, index) =>
        lane.style.setProperty("--drawn", `${drawn[index]}px`),
      );
      stops.forEach((stop, index) =>
        stop.toggleAttribute("data-off", isOff[index]),
      );
    };

    const schedule = () => {
      if (rafId === 0) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    motion.addEventListener("change", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
      if (rafId !== 0) cancelAnimationFrame(rafId);
      showAll();
    };
  }, []);

  return (
    <div
      ref={historyRef}
      className="mx-auto max-w-7xl border-t border-cream/15 px-6 py-20 md:py-28"
    >
      {children}
    </div>
  );
}
