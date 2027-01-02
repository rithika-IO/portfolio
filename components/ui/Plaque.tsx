import type { ReactNode } from "react";

const CORNERS = [
  "top-0 left-0",
  "top-0 right-0 rotate-90",
  "right-0 bottom-0 rotate-180",
  "bottom-0 left-0 -rotate-90",
] as const;
const EDGES = [
  "inset-x-6 top-0 border-t",
  "inset-y-6 right-0 border-r",
  "inset-x-6 bottom-0 border-b",
  "inset-y-6 left-0 border-l",
] as const;
const DOTTED_EDGES = [
  "inset-x-8 top-2 h-[3px] bg-repeat-x",
  "inset-y-8 right-2 w-[3px] bg-repeat-y",
  "inset-x-8 bottom-2 h-[3px] bg-repeat-x",
  "inset-y-8 left-2 w-[3px] bg-repeat-y",
] as const;

/**
 * A dark sheet with hollow corners, a rivet in each of them, and a dotted line
 * that runs around the inside. Fills the element that it is put in.
 */
export function PlaqueFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 text-brass">
      <div className="plaque-sheet absolute inset-0 bg-void" />
      {EDGES.map((edge) => (
        <span key={edge} className={`absolute border-current/70 ${edge}`} />
      ))}
      {DOTTED_EDGES.map((edge) => (
        <span key={edge} className={`plaque-dots absolute opacity-70 ${edge}`} />
      ))}
      {CORNERS.map((corner) => (
        <svg
          key={corner}
          viewBox="0 0 36 36"
          fill="none"
          stroke="currentColor"
          className={`absolute size-9 ${corner}`}
        >
          <path d="M24.500 0.500A24 24 0 0 1 0.500 24.500" strokeOpacity="0.7" />
          <path d="M32.500 9.500A31 31 0 0 1 9.500 32.500" strokeOpacity="0.7" strokeWidth="1.7" strokeLinecap="round" strokeDasharray="0 4.700" />
          <circle cx="8" cy="8" r="3.200" fill="currentColor" stroke="none" />
          <circle cx="8" cy="8" r="5.500" strokeOpacity="0.5" />
        </svg>
      ))}
    </div>
  );
}

/**
 * The name plate of a machine. The content scrolls inside of its frame when the
 * window is too low.
 */
export default function Plaque({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`relative flex flex-col ${className}`.trim()}>
      <PlaqueFrame />
      <div className="relative my-3.5 min-h-0 overflow-y-auto overscroll-contain px-8 py-4 low:py-2 xl:px-10">
        {children}
      </div>
    </div>
  );
}
