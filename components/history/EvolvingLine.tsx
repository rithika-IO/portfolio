"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createLineCanvas } from "./lineCanvas";

/**
 * Holds the history and Contact, because one line runs through both. Everything
 * is visible by default, so the page is complete without JavaScript.
 */
export default function EvolvingLine({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const line = createLineCanvas(canvas, root);
    if (!line) return;
    // Hides the plain shapes that Lane shows without a canvas.
    root.dataset.live = "";
    return () => {
      line.dispose();
      delete root.dataset.live;
    };
  }, []);

  return (
    <div ref={rootRef} className="group/line relative">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-full"
      />
      {children}
    </div>
  );
}
