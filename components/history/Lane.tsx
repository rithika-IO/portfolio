import type { Accent } from "@/lib/theme";
import LancetWindow from "./LancetWindow";

const TEXT: Record<Accent, string> = {
  cyan: "text-cyan",
  red: "text-red",
  brass: "text-brass",
  bone: "text-bone",
  violet: "text-violet",
};

/** Studies are the main line. */
const MAIN: Accent = "bone";

export interface LaneProps {
  /** Colour of a strand that leaves the line at the top and joins it below. */
  branch?: Accent;
  /** Set to false for rows without a point on the line. */
  hasPoint?: boolean;
  /** The line starts at the point instead of the top of the row. */
  isFirst?: boolean;
  /** The line ends at the point instead of the bottom of the row. */
  isLast?: boolean;
}

/** A bend between the line and the strand. Stretches without getting thicker. */
function Bend({ d, className }: { d: string; className: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`absolute left-(--main) h-(--bend) w-(--gap) overflow-visible ${className}`}
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * The line beside one row, as plain shapes. lineCanvas.ts reads its places from
 * here and draws the real one. These shapes only show when it cannot run.
 */
export default function Lane({
  branch,
  hasPoint = true,
  isFirst,
  isLast,
}: LaneProps) {
  const start = isFirst ? "top-(--point)" : "top-0";
  const end = isLast ? "h-(--point)" : "bottom-0";

  return (
    <div
      aria-hidden="true"
      data-lane=""
      data-branch={branch}
      className="relative"
    >
      <LancetWindow hasTop={isFirst} hasSill={isLast} />
      <span data-main="" className="absolute left-(--main) size-0" />
      <div className="group-data-live/line:hidden">
        {branch && (
          <div className={TEXT[branch]}>
            <Bend d="M0 0 C0 60 100 40 100 100" className="top-0" />
            <span className="absolute top-(--bend) bottom-(--bend) left-[calc(var(--main)+var(--gap))] w-[3px] -translate-x-1/2 bg-current" />
            <Bend d="M100 0 C100 60 0 40 0 100" className="bottom-0" />
          </div>
        )}
        <span
          className={`absolute left-(--main) w-[3px] -translate-x-1/2 bg-current ${TEXT[MAIN]} ${start} ${end}`}
        />
      </div>
      {hasPoint && (
        <div
          data-point=""
          className={`absolute size-0 ${
            branch
              ? "top-[calc(var(--bend)+var(--point))] left-[calc(var(--main)+var(--gap))]"
              : "top-(--point) left-(--main)"
          }`}
        >
          <span
            className={`absolute -top-2.5 -left-2.5 size-5 rounded-full border-4 border-current bg-void group-data-live/line:hidden ${TEXT[branch ?? MAIN]}`}
          />
        </div>
      )}
    </div>
  );
}
