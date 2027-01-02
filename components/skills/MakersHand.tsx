"use client";

import { useEffect, useRef } from "react";
import { createFigures } from "@/components/figures/createFigures";
import { whenNear } from "@/components/figures/whenNear";
import { rgb } from "@/lib/dots/pen";
import { PALETTE } from "@/lib/theme";
import { onReach } from "./reach";

/** From the middle of the hand to its longest fingertip, in its own units. */
const LENGTH = 1.28;
/** From the middle of the hand to the end of the arm. */
const ARM = 2.1;
/** Height of the spread fingers, in the same units. */
const SPREAD = 2.5;

/**
 * A hand with nine fingers, one for every category of skills. The finger of
 * the chosen skill lights up. Set FINGERS in scripts/statues.py when that changes. It stays in view beside the list on large
 * screens, and reaches in next to the title on small ones.
 */
export default function MakersHand() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest("section");
    if (!canvas || !section) return;

    return whenNear(section, () => {
      const hand = createFigures(canvas, {
        set: "hand",
        plan: () => {
          const scale = Math.min((canvas.clientHeight * 0.74) / SPREAD, 230);
          return {
            // Close enough to the edge that the end of the arm never shows.
            x: Math.min(canvas.clientWidth - LENGTH * scale - 6, ARM * scale),
            y: canvas.clientHeight * 0.53,
            scale,
          };
        },
        onReady: () => {
          canvas.style.opacity = "1";
        },
        onFailure: () => {
          canvas.style.opacity = "0";
        },
      });
      const stopListening = onReach(section, (reached) =>
        hand.focus(
          // Part 0 is the arm.
          reached ? reached.level + 1 : null,
          reached ? rgb(PALETTE[reached.color]) : undefined,
        ),
      );
      return () => {
        stopListening();
        hand.dispose();
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-10 right-0 h-72 w-[56%] lg:top-88 lg:right-auto lg:bottom-0 lg:left-0 lg:h-auto lg:w-[calc(max(0px,(100vw-80rem)/2)+8rem)]"
    >
      <canvas
        ref={canvasRef}
        className="size-full opacity-0 max-lg:-scale-x-100 lg:sticky lg:top-0 lg:h-svh"
      />
    </div>
  );
}
