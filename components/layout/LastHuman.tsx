"use client";

import { useEffect, useRef } from "react";
import { createFigures } from "@/components/figures/createFigures";
import { whenNear } from "@/components/figures/whenNear";
import { placeHuman } from "./placeHuman";

/** The last human, seen from behind. The galaxy is the only light. */
export default function LastHuman() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = canvas?.parentElement;
    if (!canvas || !footer) return;
    return whenNear(footer, () => {
      const figure = createFigures(canvas, {
        set: "last",
        isBacklit: true,
        plan: () => placeHuman(footer),
        onReady: () => {
          canvas.style.opacity = "1";
        },
        onFailure: () => {
          canvas.style.opacity = "0";
        },
      });
      return figure.dispose;
    });
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-0 [mask-image:linear-gradient(#000_80%,transparent_92%)] md:[mask-image:linear-gradient(#000_86%,transparent_98%)]"
    />
  );
}
