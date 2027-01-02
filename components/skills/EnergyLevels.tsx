"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Accent } from "@/lib/theme";
import { reach } from "./reach";
import { createLevelsCanvas, type LevelsCanvas } from "./levelsCanvas";

/** Set as text colour, so electrons and ports can use currentColor. */
const TEXT: Record<Accent, string> = {
  cyan: "text-cyan",
  red: "text-red",
  brass: "text-brass",
  bone: "text-bone",
  violet: "text-violet",
};
const FOCUS =
  "rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan";

export interface Level {
  title: string;
  color: Accent;
  skills: readonly string[];
}

export interface LevelProject {
  title: string;
  uses: readonly string[];
}

interface EnergyLevelsProps {
  /** From the highest level to the lowest. */
  levels: readonly Level[];
  projects: readonly LevelProject[];
}

interface Selection {
  kind: "skill" | "project";
  name: string;
}

const LIST = new Intl.ListFormat("en-GB");

function isSame(a: Selection | null, b: Selection) {
  return a?.kind === b.kind && a.name === b.name;
}

/**
 * Every category is an energy level, and every skill that a project uses is an
 * electron on it. A chosen skill jumps to the next level and shines on its
 * projects; a chosen project makes all of its skills jump. Everything is real
 * text and buttons: the canvas behind it only draws the levels and the light.
 */
export default function EnergyLevels({ levels, projects }: EnergyLevelsProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const levelsRef = useRef<LevelsCanvas>(null);
  const [pinned, setPinned] = useState<Selection | null>(null);
  const [preview, setPreview] = useState<Selection | null>(null);
  const active = preview ?? pinned;

  const colorOf = useMemo(
    () =>
      new Map(
        levels.flatMap(({ skills, color }) =>
          skills.map((skill) => [skill, color] as const),
        ),
      ),
    [levels],
  );
  const beams = useMemo(
    () =>
      projects.flatMap(({ title, uses }) =>
        uses
          .filter((skill) =>
            active?.kind === "skill"
              ? skill === active.name
              : title === active?.name,
          )
          .map((skill) => ({
            skill,
            project: title,
            color: colorOf.get(skill) ?? ("bone" as const),
          })),
      ),
    [active, colorOf, projects],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const panel = panelRef.current;
    if (!canvas || !panel) return;
    const drawing = createLevelsCanvas(canvas, panel);
    levelsRef.current = drawing;
    return () => {
      drawing?.dispose();
      levelsRef.current = null;
    };
  }, []);

  useEffect(() => {
    levelsRef.current?.show(beams);
  }, [beams]);

  const skillName = active?.kind === "skill" ? active.name : null;
  useEffect(() => {
    const level = levels.findIndex(
      ({ skills }) => skillName !== null && skills.includes(skillName),
    );
    if (!panelRef.current) return;
    reach(
      panelRef.current,
      level === -1 ? null : { level, color: levels[level].color },
    );
  }, [skillName, levels]);

  const litSkills = new Set(beams.map(({ skill }) => skill));
  const litProjects = new Set(beams.map(({ project }) => project));
  const usedSkills = new Set(projects.flatMap(({ uses }) => uses));
  // A chosen skill lends its colour to the projects that it shines on.
  const projectColor =
    active?.kind === "skill" ? (colorOf.get(active.name) ?? "bone") : "bone";

  let summary = "";
  if (active?.kind === "skill") {
    summary = `${active.name} is used in ${LIST.format(litProjects)}`;
  } else if (active) {
    summary = `${active.name} uses ${LIST.format(litSkills)}`;
  }

  /** Mouse and keyboard preview. A click keeps it, another click lets go. */
  const selectable = (selection: Selection) => ({
    type: "button" as const,
    "aria-pressed": isSame(pinned, selection),
    onClick: () => {
      const isLettingGo = isSame(pinned, selection);
      setPinned(isLettingGo ? null : selection);
      if (isLettingGo) setPreview(null);
    },
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") setPreview(selection);
    },
    onPointerLeave: () => setPreview(null),
    onFocus: () => setPreview(selection),
    onBlur: () => setPreview(null),
  });

  return (
    <div
      ref={panelRef}
      className="relative lg:grid lg:grid-cols-[8rem_minmax(0,1fr)_15rem] lg:gap-x-10 xl:gap-x-16"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      />
      <p aria-live="polite" className="sr-only">
        {summary}
      </p>

      {/* The canvas draws the real spacing of the levels here. */}
      <div data-ruler="" aria-hidden="true" className="hidden lg:block" />

      <div className="relative">
        <LevelLine />
        {levels.map(({ title, color, skills }) => (
          <div key={title}>
            <div className="pt-9 pb-6 md:pt-11 md:pb-7">
              <h3 className="font-display text-2xl leading-none tracking-wide text-bone md:text-3xl">
                {title}
              </h3>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-0.5">
                {skills.map((skill) => (
                  <li key={skill}>
                    {usedSkills.has(skill) ? (
                      <button
                        {...selectable({ kind: "skill", name: skill })}
                        className={`flex items-center gap-2 py-2 text-sm transition-colors duration-200 md:text-base ${FOCUS} ${skillTone(
                          active !== null,
                          litSkills.has(skill),
                        )}`}
                      >
                        <Electron
                          skill={skill}
                          color={color}
                          hasJumped={litSkills.has(skill)}
                        />
                        <span
                          className={
                            litSkills.has(skill)
                              ? "relative -mx-1 rounded-xs bg-void px-1"
                              : undefined
                          }
                        >
                          {skill}
                        </span>
                      </button>
                    ) : (
                      // No project yet: a quiet box, without an electron.
                      <span
                        className={`group flex items-center gap-2 py-2 text-sm transition-colors duration-200 hover:text-bone md:text-base ${skillTone(
                          active !== null,
                          false,
                        )}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`size-2.5 shrink-0 rounded-[2px] border border-current opacity-60 transition-colors group-hover:bg-current ${TEXT[color]}`}
                        />
                        {skill}
                      </span>
                    )}
                  </li>
                ))}
              </ul>

              {/* No room for light on small screens, so say it in words. */}
              {active?.kind === "skill" &&
                (skills as readonly string[]).includes(active.name) && (
                  <p
                    aria-hidden="true"
                    className={`mt-2 border-l-4 border-current pl-3 text-sm leading-relaxed lg:hidden ${TEXT[color]}`}
                  >
                    <span className="text-bone">{summary}</span>
                  </p>
                )}
            </div>
            <LevelLine />
          </div>
        ))}
      </div>

      {/* Stays in view, so the light always arrives somewhere visible. */}
      <div className="relative hidden lg:block">
        <ul className="sticky top-28 flex h-[min(calc(100svh-11rem),35rem)] flex-col justify-between">
          {projects.map(({ title }) => {
            const isLit = litProjects.has(title);
            return (
              <li key={title}>
                <button
                  {...selectable({ kind: "project", name: title })}
                  className={`flex w-full items-center gap-3 py-1.5 text-left font-display text-xl leading-tight tracking-wide transition-colors duration-200 ${FOCUS} ${
                    isLit
                      ? TEXT[projectColor]
                      : active
                        ? "text-muted/45"
                        : "text-muted hover:text-bone"
                  }`}
                >
                  <span
                    data-project-port={title}
                    aria-hidden="true"
                    className={`size-3 shrink-0 rounded-full border-2 border-current transition-colors ${
                      isLit ? "bg-current" : "bg-void"
                    }`}
                  />
                  {title}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Everything that is not chosen steps back. */
function skillTone(hasActive: boolean, isLit: boolean) {
  if (isLit) return "text-bone";
  return hasActive ? "text-muted/45" : "text-muted hover:text-bone";
}

/** Marks where the canvas draws a level. */
function LevelLine() {
  return <div data-level-line="" aria-hidden="true" className="h-px" />;
}

/** levelsCanvas.ts measures the distance to the next level as --jump. */
function Electron({
  skill,
  color,
  hasJumped,
}: {
  skill: string;
  color: Accent;
  hasJumped: boolean;
}) {
  return (
    <span
      data-home={skill}
      aria-hidden="true"
      className={`relative size-2.5 shrink-0 ${TEXT[color]}`}
    >
      <span
        data-electron={skill}
        className={`absolute inset-0 rounded-full bg-current transition-[transform,box-shadow] duration-350 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none ${
          hasJumped
            ? "translate-y-(--jump,0) shadow-[0_0_14px_2px_currentColor]"
            : ""
        }`}
      />
    </span>
  );
}
