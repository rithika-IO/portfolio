"use client";

import { useEffect, useRef } from "react";
import { SCALE_END, SCALE_START, SCALE_STOPS } from "@/content/lore";

const MARKS = [
  { type: 1, label: "I" },
  { type: 2, label: "II" },
  { type: 3, label: "III" },
] as const;

const NAMES = ["part of a planet", "a whole planet", "a whole star", "a whole galaxy"];

/** Place of a type on the scale, in percent from the top. */
const placeOf = (type: number) =>
  ((type - SCALE_START) / (SCALE_END - SCALE_START)) * 100;

/** Rises evenly between the tops of the sections in SCALE_STOPS. */
function readType() {
  const view = window.innerHeight * 0.5;
  const page = document.documentElement;
  const places = [
    { at: view, type: SCALE_START },
    ...SCALE_STOPS.flatMap(({ id, type }) => {
      const top = document.getElementById(id)?.getBoundingClientRect().top;
      return top === undefined ? [] : [{ at: top + window.scrollY, type }];
    }),
    { at: page.scrollHeight - window.innerHeight + view, type: SCALE_END },
  ];
  const now = window.scrollY + view;
  const next = places.findIndex(({ at }) => at > now);
  if (next === 0) return SCALE_START;
  if (next === -1) return SCALE_END;
  const from = places[next - 1];
  const to = places[next];
  return from.type + ((to.type - from.type) * (now - from.at)) / (to.at - from.at);
}

/**
 * The Kardashev scale along the right edge. It climbs from today's humanity to
 * a civilization with a whole galaxy while the page scrolls. Narrow enough for
 * the margin of a phone, and only for the eyes: Gallery explains it in words.
 */
export default function CivilizationScale() {
  const needleRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const needle = needleRef.current;
    const label = labelRef.current;
    if (!needle || !label) return;
    let rafId = 0;
    let shown = "";

    const update = () => {
      rafId = 0;
      const type = readType();
      needle.style.top = `${placeOf(type)}%`;
      const text = `Type ${type.toFixed(2)}, ${NAMES[Math.floor(type + 0.005)]}`;
      if (text === shown) return;
      shown = text;
      // Hangs from the needle, and stands on it in the lower half.
      const isLow = placeOf(type) > 50;
      label.style.top = isLow ? "auto" : "0.5rem";
      label.style.bottom = isLow ? "0.5rem" : "auto";
      label.textContent = text;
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
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-24 right-0 bottom-8 z-40 w-6 font-display text-muted noscript:hidden lg:w-8"
    >
      <span className="scale-marks absolute inset-y-0 right-0 w-1.5 opacity-60 lg:w-2" />
      {MARKS.map(({ type, label }) => (
        <span
          key={label}
          className="absolute right-0 flex -translate-y-1/2 items-center gap-1 text-xs leading-none lg:text-sm"
          style={{ top: `${placeOf(type)}%` }}
        >
          {label}
          <span className="h-px w-2.5 bg-muted lg:w-3.5" />
        </span>
      ))}
      <div ref={needleRef} className="absolute right-0 h-0 w-full" style={{ top: 0 }}>
        <span className="absolute right-0 h-0.75 w-3.5 -translate-y-1/2 rounded-l-full bg-red lg:w-5" />
        <span
          ref={labelRef}
          className="absolute right-2 bg-void/70 py-1 text-xs leading-none tracking-wider whitespace-nowrap text-bone uppercase [writing-mode:vertical-rl] lg:right-2.5 lg:text-sm"
        >
          Type {SCALE_START}
        </span>
      </div>
    </div>
  );
}
