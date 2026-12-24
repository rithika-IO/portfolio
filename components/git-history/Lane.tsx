import type { StickerColor } from "@/content/portfolio";

const TEXT: Record<StickerColor, string> = {
  teal: "text-sticker-teal",
  pink: "text-sticker-pink",
  yellow: "text-sticker-yellow",
  orange: "text-sticker-orange",
  green: "text-sticker-green",
};

/** Studies are the main branch. */
const MAIN: StickerColor = "orange";

export interface LaneProps {
  /** Colour of a branch that leaves main at the top and merges at the bottom. */
  branch?: StickerColor;
  /** Set to false for rows without a commit. */
  hasCommit?: boolean;
  /** Main starts at the commit instead of the top of the row. */
  isFirst?: boolean;
  /** Main ends at the commit instead of the bottom of the row. */
  isLast?: boolean;
}

/** A bend between main and the branch. Stretches without getting thicker. */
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
        strokeWidth="6"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Lines({
  branch,
  isFirst,
  isLast,
  isGhost = false,
}: LaneProps & { isGhost?: boolean }) {
  const main = isGhost ? "text-cream/10" : TEXT[MAIN];
  const mainEnds = `${isFirst ? "top-(--commit)" : "top-0"} ${
    isLast ? "h-(--commit)" : "bottom-0"
  }`;

  return (
    <>
      {branch && (
        <div className={isGhost ? "text-cream/10" : TEXT[branch]}>
          <Bend d="M0 0 C0 60 100 40 100 100" className="top-0" />
          <span className="absolute top-(--bend) bottom-(--bend) left-[calc(var(--main)+var(--gap))] w-1.5 -translate-x-1/2 bg-current" />
          <Bend d="M100 0 C100 60 0 40 0 100" className="bottom-0" />
        </div>
      )}
      <span
        className={`absolute left-(--main) w-1.5 -translate-x-1/2 bg-current ${main} ${mainEnds}`}
      />
    </>
  );
}

/** The lines and commits beside one row of the history. */
export default function Lane(props: LaneProps) {
  const { branch, hasCommit = true } = props;

  return (
    <div aria-hidden="true" data-lane="" className="relative">
      <Lines {...props} isGhost />
      <div className="absolute inset-x-0 top-0 -bottom-px [clip-path:inset(0_-1rem_calc(100%-var(--drawn,100%))_-1rem)]">
        <Lines {...props} />
      </div>
      {hasCommit && (
        <div
          data-reach=""
          className={`group absolute size-0 ${
            branch
              ? "top-[calc(var(--bend)+var(--commit))] left-[calc(var(--main)+var(--gap))]"
              : "top-(--commit) left-(--main)"
          }`}
        >
          <span
            className={`absolute -top-3 -left-3 size-6 rounded-full border-[6px] border-current bg-charcoal transition-transform duration-300 group-data-off:scale-0 motion-reduce:transition-none md:-top-4 md:-left-4 md:size-8 ${TEXT[branch ?? MAIN]}`}
          />
        </div>
      )}
      {branch && (
        // The merge commit, back on main.
        <div
          data-reach=""
          className="group absolute bottom-0 left-(--main) size-0"
        >
          <span
            className={`absolute -top-2 -left-2 size-4 rounded-full bg-current transition-transform duration-300 group-data-off:scale-0 motion-reduce:transition-none ${TEXT[MAIN]}`}
          />
        </div>
      )}
    </div>
  );
}
