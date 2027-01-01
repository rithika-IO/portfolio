"use client";

import { useEffect, useRef, useState } from "react";

const OFFSET = 20;
/** Share of the remaining distance covered per frame at 60 fps. */
const FOLLOW = 0.25;

/** Reads what the label should say, or null when there is nothing to say. */
function readLabel(element: Element | null) {
  const target = element?.closest<HTMLElement>("[data-cursor]");
  if (!target) return null;
  const isOpen = target.closest("details")?.open ?? false;
  return (isOpen && target.dataset.cursorOpen) || target.dataset.cursor || null;
}

/**
 * Small label that follows the pointer over elements with data-cursor. The
 * pointer itself is a plain CSS cursor (app/globals.css), so it never lags and
 * still works if this script does not run. Purely visual: every element keeps
 * its own accessible name.
 */
export default function CursorLabel() {
  const labelRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0, isInside: false };
    const position = { x: 0, y: 0 };
    let isShown = false;
    let rafId = 0;
    let lastTime = 0;

    const place = (time: number) => {
      rafId = 0;
      const label = labelRef.current;
      if (!label) return;

      // Move to the other side of the pointer near the right and bottom edges.
      const { offsetWidth: width, offsetHeight: height } = label;
      const fitsRight = pointer.x + OFFSET + width + 8 < window.innerWidth;
      const fitsBelow = pointer.y + OFFSET + height + 8 < window.innerHeight;
      const x = fitsRight ? pointer.x + OFFSET : pointer.x - OFFSET / 2 - width;
      const y = fitsBelow ? pointer.y + OFFSET : pointer.y - OFFSET / 2 - height;

      const frames = Math.min((time - lastTime) / (1000 / 60), 4);
      lastTime = time;
      const step = reducedMotion.matches ? 1 : 1 - (1 - FOLLOW) ** frames;
      position.x += (x - position.x) * step;
      position.y += (y - position.y) * step;
      label.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;

      const isSettled =
        Math.abs(x - position.x) < 0.1 && Math.abs(y - position.y) < 0.1;
      if (isShown && !isSettled) rafId = requestAnimationFrame(place);
    };

    const wake = () => {
      if (rafId !== 0) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(place);
    };

    const update = (element: Element | null) => {
      const label = pointer.isInside ? readLabel(element) : null;
      // The old text stays while the label fades out.
      if (label !== null) {
        setText(label);
        if (!isShown) {
          position.x = pointer.x + OFFSET;
          position.y = pointer.y + OFFSET;
        }
      }
      isShown = label !== null;
      setIsVisible(isShown);
      if (isShown) wake();
    };

    const elementUnderPointer = () =>
      document.elementFromPoint(pointer.x, pointer.y);

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.isInside = true;
      update(event.target instanceof Element ? event.target : null);
    };
    const handleLeave = () => {
      pointer.isInside = false;
      update(null);
    };
    // Scrolling and opening details change what is under a still pointer.
    const handleChange = () => {
      if (pointer.isInside) update(elementUnderPointer());
    };

    const root = document.documentElement;
    root.addEventListener("pointermove", handleMove, { passive: true });
    root.addEventListener("pointerleave", handleLeave);
    window.addEventListener("scroll", handleChange, { passive: true });
    document.addEventListener("toggle", handleChange, true);

    return () => {
      root.removeEventListener("pointermove", handleMove);
      root.removeEventListener("pointerleave", handleLeave);
      window.removeEventListener("scroll", handleChange);
      document.removeEventListener("toggle", handleChange, true);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={labelRef}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-60 rounded-md border border-void bg-bone px-2.5 py-1 text-xs font-medium whitespace-nowrap text-void transition-opacity duration-150 select-none ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {text}
    </div>
  );
}
