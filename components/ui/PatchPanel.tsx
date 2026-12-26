"use client";

import { useEffect, useRef, useState } from "react";
import type { StickerColor } from "@/content/portfolio";

/** Set as text colour, so ports, cables and plugs can use currentColor. */
const CABLE_COLOR: Record<StickerColor | "coral" | "cream" | "blue", string> = {
  teal: "text-sticker-teal",
  pink: "text-sticker-pink",
  yellow: "text-sticker-yellow",
  orange: "text-sticker-orange",
  green: "text-sticker-green",
  coral: "text-coral",
  cream: "text-cream",
  blue: "text-cable-blue",
};

export interface PatchGroup {
  title: string;
  color: keyof typeof CABLE_COLOR;
  skills: readonly string[];
}

export interface PatchProject {
  title: string;
  uses: readonly string[];
}

interface PatchPanelProps {
  groups: readonly PatchGroup[];
  projects: readonly PatchProject[];
}

interface Selection {
  kind: "skill" | "project";
  name: string;
}

interface Point {
  x: number;
  y: number;
}

const LIST = new Intl.ListFormat("en-GB");

function isSame(a: Selection | null, b: Selection) {
  return a?.kind === b.kind && a.name === b.name;
}

/** A cable that hangs a little, like a real one. */
function cablePath(from: Point, to: Point) {
  const sag = 26 + Math.abs(to.x - from.x) * 0.09;
  return `M ${from.x} ${from.y} C ${from.x} ${from.y + sag * 1.6}, ${to.x - 90} ${to.y + sag}, ${to.x} ${to.y}`;
}

export default function PatchPanel({ groups, projects }: PatchPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<ReadonlyMap<string, Point>>(new Map());
  const [pinned, setPinned] = useState<Selection | null>(null);
  const [preview, setPreview] = useState<Selection | null>(null);
  const active = preview ?? pinned;

  /* Cables end at real elements, so measure them whenever the layout moves. */
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const measure = () => {
      const origin = panel.getBoundingClientRect();
      const next = new Map<string, Point>();
      panel.querySelectorAll<HTMLElement>("[data-port]").forEach((element) => {
        const rect = element.getBoundingClientRect();
        next.set(element.dataset.port ?? "", {
          x: rect.left - origin.left + rect.width / 2,
          y: rect.top - origin.top + rect.height / 2,
        });
      });
      setPoints(next);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    // Fonts can change the width of every name without resizing the panel.
    let isMounted = true;
    document.fonts.ready.then(() => {
      if (isMounted) measure();
    });
    return () => {
      isMounted = false;
      observer.disconnect();
    };
  }, []);

  const links = projects.flatMap((project) =>
    project.uses
      .filter((skill) =>
        active?.kind === "skill"
          ? skill === active.name
          : project.title === active?.name,
      )
      .map((skill) => ({ skill, project: project.title })),
  );
  const litSkills = new Set(links.map(({ skill }) => skill));
  const litProjects = new Set(links.map(({ project }) => project));
  const colorOf = new Map(
    groups.flatMap(({ skills, color }) =>
      skills.map((skill) => [skill, CABLE_COLOR[color]] as const),
    ),
  );
  const usedSkills = new Set(projects.flatMap(({ uses }) => uses));

  // A selected skill lends its colour to the projects it is plugged into.
  const projectColor =
    active?.kind === "skill" ? colorOf.get(active.name) : CABLE_COLOR.cream;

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
      const isUnplugging = isSame(pinned, selection);
      setPinned(isUnplugging ? null : selection);
      if (isUnplugging) setPreview(null);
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
      className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16 xl:gap-24"
    >
      <p aria-live="polite" className="sr-only">
        {summary}
      </p>

      <div className="space-y-9">
        <p className="text-base leading-relaxed text-cream/85 md:text-lg">
          Choose a skill to see which projects use it.
        </p>
        {groups.map((group) => (
          <div key={group.title}>
            <h3 className="font-display text-2xl leading-none tracking-wide text-cream">
              {group.title}
            </h3>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
              {group.skills.map((skill) => (
                <li key={skill}>
                  {usedSkills.has(skill) ? (
                    <button
                      {...selectable({ kind: "skill", name: skill })}
                      className={`flex items-center gap-2 rounded-xs py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral md:text-base ${
                        litSkills.has(skill)
                          ? "relative z-10 text-cream"
                          : "text-muted"
                      }`}
                    >
                      <Port
                        id={`skill:${skill}`}
                        color={CABLE_COLOR[group.color]}
                        isLit={litSkills.has(skill)}
                      />
                      <Name isLit={litSkills.has(skill)}>{skill}</Name>
                    </button>
                  ) : (
                    // Nothing to plug in, so it lights up but is not a button.
                    <span className="group flex items-center gap-2 py-1.5 text-sm text-muted transition-colors hover:text-cream md:text-base">
                      <Port
                        id={`skill:${skill}`}
                        color={CABLE_COLOR[group.color]}
                        isLit={false}
                      />
                      {skill}
                    </span>
                  )}
                </li>
              ))}
            </ul>

            {/* No room for cables on small screens, so say it in words. */}
            {active?.kind === "skill" && group.skills.includes(active.name) && (
              <p
                aria-hidden="true"
                className={`mt-2 border-l-4 border-current pl-3 text-sm leading-relaxed lg:hidden ${CABLE_COLOR[group.color]}`}
              >
                <span className="text-cream">{summary}</span>
              </p>
            )}
          </div>
        ))}
      </div>

      <ul className="hidden flex-col justify-between py-2 lg:flex">
        {projects.map(({ title }) => {
          const isLit = litProjects.has(title);
          return (
            <li key={title}>
              <button
                {...selectable({ kind: "project", name: title })}
                className={`flex w-full items-center gap-3 rounded-xs py-1.5 text-left font-display text-xl leading-tight tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral ${
                  isLit ? `relative z-10 ${projectColor}` : "text-muted"
                }`}
              >
                <Port
                  id={`project:${title}`}
                  color={isLit ? "" : "text-cream"}
                  isLit={isLit}
                />
                <Name isLit={isLit}>{title}</Name>
              </button>
            </li>
          );
        })}
      </ul>

      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block"
      >
        {links.map(({ skill, project }) => {
          const from = points.get(`skill:${skill}`);
          const to = points.get(`project:${project}`);
          if (!from || !to) return null;
          const path = cablePath(from, to);
          return (
            <g key={`${skill}:${project}`} className={colorOf.get(skill)} fill="none">
              {[
                { width: 7, className: "stroke-charcoal" },
                { width: 3.5, className: "stroke-current" },
              ].map(({ width, className }) => (
                <path
                  key={width}
                  d={path}
                  pathLength={1}
                  strokeDasharray={1}
                  strokeWidth={width}
                  className={`${className} motion-safe:animate-[cable-draw_450ms_ease-out]`}
                />
              ))}
              {[from, to].map(({ x, y }) => (
                <rect
                  key={`${x}:${y}`}
                  x={x - 5}
                  y={y - 5}
                  width={10}
                  height={10}
                  rx={2}
                  className="fill-current"
                />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Names in use sit above the cables, so no cable crosses them out. */
function Name({ isLit, children }: { isLit: boolean; children: string }) {
  return (
    <span className={isLit ? "rounded-xs bg-charcoal px-1 -mx-1" : undefined}>
      {children}
    </span>
  );
}

function Port({
  id,
  color,
  isLit,
}: {
  id: string;
  color: string;
  isLit: boolean;
}) {
  return (
    <span
      data-port={id}
      aria-hidden="true"
      className={`size-3.5 shrink-0 rounded-[3px] border-2 border-current ${color} ${
        isLit
          ? "bg-current"
          : "bg-ink opacity-55 group-hover:bg-current group-hover:opacity-100"
      }`}
    />
  );
}
