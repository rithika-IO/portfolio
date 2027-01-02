"use client";

import { useEffect, useRef } from "react";
import { createFigures } from "@/components/figures/createFigures";
import { whenNear } from "@/components/figures/whenNear";
import { rgb } from "@/lib/dots/pen";
import { PALETTE } from "@/lib/theme";
import { onPower } from "./transmit";

/** Height of the box and of its part above the middle, in units of the bust. */
const HEIGHT = 2.75;
const ABOVE = 1.72;

/**
 * A colossal bust with dishes for ears and aerials for a crown. The line of the
 * history ends in its head, and the transmitter hangs on its chest and lights
 * it from below whenever something is sent.
 */
export default function Listener({ className = "" }: { className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;

    let figure: ReturnType<typeof createFigures> | null = null;
    let power: Parameters<Parameters<typeof onPower>[1]>[0] = null;
    const shine = () => figure?.lamp(power && rgb(PALETTE[power]));
    const stopListening = onPower(box, (color) => {
      power = color;
      shine();
    });
    const stopFigure = whenNear(box, () => {
      figure = createFigures(canvas, {
        set: "listener",
        plan: () => {
          const scale = box.clientHeight / HEIGHT;
          return { x: canvas.clientWidth / 2, y: ABOVE * scale, scale };
        },
        lampAt: [0, -0.62, 0.62],
        onReady: () => {
          canvas.style.opacity = "1";
        },
        onFailure: () => {
          canvas.style.opacity = "0";
        },
      });
      shine();
      return () => {
        figure?.dispose();
        figure = null;
      };
    });
    return () => {
      stopListening();
      stopFigure();
    };
  }, []);

  return (
    <div ref={boxRef} aria-hidden="true" className={`relative aspect-[1.9/2.75] ${className}`.trim()}>
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-y-0 left-1/2 h-full w-[135%] max-w-none -translate-x-1/2 opacity-0"
      />
      <span data-line-end="" className="absolute top-[21%] left-1/2 size-0" />
      {/* The transmitter. The cable goes out below. */}
      <div data-beacon="" className="absolute top-[74.500%] left-1/2 h-[24%] w-[28%] -translate-x-1/2">
        <span data-cable-start="" className="absolute bottom-0 left-1/2 size-0" />
        <canvas className="pointer-events-none absolute top-1/2 left-1/2 max-w-none -translate-1/2" />
      </div>
    </div>
  );
}
