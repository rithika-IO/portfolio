"use client";

import { useEffect, useRef } from "react";
import LoreLine from "@/components/ui/LoreLine";
import Tracery from "@/components/ui/Tracery";
import { SectionTitle } from "@/components/ui/Section";
import { GALLERY, LORE } from "@/content/lore";
import { createFigures, type Figures } from "./createFigures";
import { whenNear } from "./whenNear";

/** Width of a bust compared to its niche. */
const BUST_SIZE = 0.62;
/** From the middle of a bust down to its base, in its own units. */
const BASE = 0.97;

/** One pointed arch on two columns, drawn in dots like everything else. */
function Niche() {
  return (
    <svg
      viewBox="0 0 172 390"
      aria-hidden="true"
      className="absolute inset-0 size-full overflow-visible text-brass"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      <path d="M3 388V142A163 163 0 0 1 86 3A163 163 0 0 1 169 142V388" strokeWidth="2.2" strokeDasharray="0 4" />
      <path d="M13 388V146A150 150 0 0 1 86 20A150 150 0 0 1 159 146V388" strokeWidth="1.6" strokeDasharray="0 4.500" opacity="0.6" />
      <path d="M-2 142H18M154 142H174M-2 149H18M154 149H174" strokeWidth="1.8" strokeDasharray="0 3.300" />
      <path d="M-4 388H176M0 381H172" strokeWidth="2" strokeDasharray="0 4" />
    </svg>
  );
}

/** Six imagined descendants of humanity, each one further from us. */
export default function Gallery() {
  const listRef = useRef<HTMLUListElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const figuresRef = useRef<Figures>(null);

  useEffect(() => {
    const list = listRef.current;
    const canvas = canvasRef.current;
    if (!list || !canvas) return;
    const niches = [...list.querySelectorAll<HTMLElement>("[data-niche]")];

    return whenNear(list, () => {
      const figures = createFigures(canvas, {
        set: "gallery",
        plan: () => {
          const origin = canvas.getBoundingClientRect();
          const boxes = niches.map((niche) => niche.getBoundingClientRect());
          const [first, second] = boxes;
          const columns = boxes.filter(({ top }) => Math.abs(top - first.top) < 2).length;
          const scale = first.width * BUST_SIZE;
          return {
            x: first.left - origin.left + first.width / 2,
            y: first.bottom - origin.top - BASE * scale,
            scale,
            grid: {
              columns,
              stepX: second.left - first.left,
              stepY: (boxes[columns]?.top ?? first.top) - first.top,
            },
          };
        },
        onReady: () => {
          canvas.style.opacity = "1";
        },
        onFailure: () => {
          canvas.style.opacity = "0";
        },
      });
      figuresRef.current = figures;
      return () => {
        figures.dispose();
        figuresRef.current = null;
      };
    });
  }, []);

  return (
    <section id="gallery" aria-labelledby="gallery-title" className="relative scroll-mt-16 bg-void">
      <Tracery id="gallery-border" />
      <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
        <div id="gallery-title">
          <LoreLine className="mb-4">{LORE.gallery}</LoreLine>
          <SectionTitle size="small">{GALLERY.title}</SectionTitle>
        </div>
        <p className="mt-6 max-w-[62ch] text-base leading-relaxed text-bone/85 md:text-lg">
          {GALLERY.intro}
        </p>

        <div className="relative mt-14 md:mt-16">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-12 -top-10 bottom-0 h-[calc(100%+2.5rem)] w-[calc(100%+6rem)] opacity-0"
          />
          <ul ref={listRef} className="grid grid-cols-2 gap-x-5 gap-y-14 md:grid-cols-3 md:gap-x-8 lg:grid-cols-6 lg:gap-x-4 xl:gap-x-5">
            {GALLERY.figures.map(({ name, type, text }, index) => (
              <li
                key={name}
                onPointerEnter={() => figuresRef.current?.focus(index)}
                onPointerLeave={() => figuresRef.current?.focus(null)}
              >
                <div data-niche="" className="relative aspect-[172/390]">
                  <Niche />
                </div>
                <h3 className="mt-4 font-display text-2xl leading-none tracking-wide text-bone md:text-3xl lg:text-2xl xl:text-3xl">
                  {name}
                </h3>
                <p className="mt-1.5 text-sm text-brass">{type}</p>
                <p className="mt-2 max-w-[24ch] text-sm leading-relaxed text-muted xl:text-base">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
