"use client";

import { useEffect, useRef } from "react";
import { createFigures, type Figures } from "@/components/figures/createFigures";
import { rgb } from "@/lib/dots/pen";
import { releaseCanvases } from "@/lib/dots/renderer";
import { PALETTE } from "@/lib/theme";

/** Part of the bust that is seen, from its chest to its crown, in its units. */
const HEIGHT = 2.3;
const ABOVE = 1.68;

/** The listener from Contact. The lamp on its chest is on while it thinks. */
export default function HelperStatue({
  isThinking,
  className = "",
}: {
  isThinking: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const figureRef = useRef<Figures>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const figure = createFigures(canvas, {
      set: "listener",
      plan: () => {
        const scale = canvas.clientHeight / HEIGHT;
        return { x: canvas.clientWidth / 2, y: ABOVE * scale, scale };
      },
      lampAt: [0, -0.3, 0.75],
      onReady: () => {
        canvas.style.opacity = "1";
      },
      onFailure: () => {
        canvas.style.opacity = "0";
      },
    });
    figureRef.current = figure;
    return () => {
      figureRef.current = null;
      figure.dispose();
      releaseCanvases(canvas);
    };
  }, []);

  useEffect(() => {
    figureRef.current?.lamp(isThinking ? rgb(PALETTE.cyan) : null);
  }, [isThinking]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none opacity-0 transition-opacity duration-500 ${className}`}
    />
  );
}
