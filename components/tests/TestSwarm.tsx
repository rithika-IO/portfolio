"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import LoreLine from "@/components/ui/LoreLine";
import type { TestSuite } from "@/content/tests";
import { rgb } from "@/lib/dots/pen";
import { PALETTE } from "@/lib/theme";
import { createSwarm, type Swarm } from "./createSwarm";

/** One colour per suite, in order. */
const SUITES = [
  { color: PALETTE.violet, background: "bg-violet" },
  { color: PALETTE.cyan, background: "bg-cyan" },
  { color: PALETTE.brass, background: "bg-brass" },
  { color: PALETTE.red, background: "bg-red" },
  { color: PALETTE.green, background: "bg-green" },
] as const;

interface TestSwarmProps {
  lore: string;
  statement: string;
  suites: readonly TestSuite[];
}

/**
 * Every automated test as a light around a star. A light is a blur until the
 * scroll reaches it, and then locks to one place: the test passes. Without
 * WebGL or JavaScript, the same tests are a wall of squares.
 */
export default function TestSwarm({ lore, statement, suites }: TestSwarmProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const swarmRef = useRef<Swarm>(null);
  const [isLive, setIsLive] = useState(false);
  const names = useMemo(() => suites.flatMap(({ tests }) => tests), [suites]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const counter = countRef.current;
    if (!stage || !canvas || !counter) return;

    const showCount = (count: number) => {
      counter.textContent = String(count);
    };
    const stop = () => {
      swarmRef.current?.dispose();
      swarmRef.current = null;
      delete stage.dataset.cursor;
      showCount(names.length);
      setIsLive(false);
    };

    // Built shortly before it is needed, so the page itself loads faster.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        swarmRef.current = createSwarm(stage, canvas, {
          sizes: suites.map(({ tests }) => tests.length),
          colors: suites.map((_, index) => rgb(SUITES[index].color)),
          onCount: showCount,
          onHover: (light) => {
            // CursorLabel shows this next to the pointer.
            if (light === null) delete stage.dataset.cursor;
            else stage.dataset.cursor = names[light];
          },
          onFailure: stop,
        });
        setIsLive(swarmRef.current !== null);
      },
      { rootMargin: "60% 0px" },
    );
    observer.observe(stage);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [suites, names]);

  return (
    <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-10 px-6 py-20 md:py-28 lg:grid-cols-[9fr_13fr]">
      <div>
        <LoreLine className="mb-5">{lore}</LoreLine>
        <p className="font-serif text-[clamp(1.75rem,3.1vw,3.25rem)] leading-[1.14] font-semibold tracking-tight text-pretty text-bone">
          {statement}
        </p>
      </div>

      <div
        ref={stageRef}
        aria-hidden="true"
        className="relative flex aspect-square items-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:aspect-[7/6] min-[90rem]:-mr-[5vw]"
      >
        {/* The glow of the star. */}
        <div
          className={`pointer-events-none absolute top-1/2 left-1/2 aspect-square w-3/5 -translate-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--brass)_42%,transparent),color-mix(in_srgb,var(--red)_16%,transparent)_38%,transparent)] ${isLive ? "" : "opacity-0"}`}
        />
        <canvas
          ref={canvasRef}
          className={`pointer-events-none absolute -inset-x-6 -inset-y-[8%] h-[116%] w-[calc(100%+3rem)] transition-opacity duration-500 ${isLive ? "" : "opacity-0"}`}
        />
        {!isLive && (
          <div className="grid w-full grid-cols-21 gap-0.5 md:grid-cols-31 md:gap-1">
            {suites.flatMap(({ project, tests }, suite) =>
              tests.map((name, index) => (
                <span
                  key={`${project}-${index}`}
                  data-cursor={name}
                  className={`aspect-square rounded-[2px] hover:bg-bone ${SUITES[suite].background}`}
                />
              )),
            )}
          </div>
        )}
      </div>

      <div className="self-end">
        <p className="flex items-end gap-4 text-bone" aria-hidden="true">
          <span
            ref={countRef}
            className="font-display text-[clamp(5rem,10vw,9rem)] leading-[0.8] tabular-nums"
          >
            {names.length}
          </span>
          <span className="text-lg leading-tight md:text-xl">
            automated
            <br />
            tests
          </span>
        </p>
        <ul
          className="-mx-2 mt-6 flex flex-wrap gap-x-4 text-base text-bone"
          onPointerLeave={() => swarmRef.current?.choose(null)}
        >
          {suites.map(({ project, tests }, suite) => (
            <li
              key={project}
              onPointerEnter={() => swarmRef.current?.choose(suite)}
              className="flex items-center gap-2.5 px-2 py-1"
            >
              <span
                aria-hidden="true"
                className={`size-3 rounded-full ${SUITES[suite].background}`}
              />
              {tests.length} in {project}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
