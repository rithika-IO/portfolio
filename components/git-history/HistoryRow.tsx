import type { ReactNode } from "react";
import Lane, { type LaneProps } from "./Lane";

interface HistoryRowProps extends LaneProps {
  as?: "div" | "li";
  date?: string;
  children: ReactNode;
}

/**
 * One row: the date, the lines and the content. The custom properties place
 * the lines, so the lines and the commits always agree with each other.
 */
export default function HistoryRow({
  as: Tag = "li",
  date,
  children,
  ...lane
}: HistoryRowProps) {
  // A branch needs room for the bend before and after its content.
  const space = lane.branch
    ? "pt-(--bend) pb-[calc(var(--bend)+1rem)]"
    : lane.isLast
      ? ""
      : "pb-16 md:pb-24";

  return (
    <Tag className="grid grid-cols-[4.5rem_1fr] [--bend:4rem] [--commit:0.75rem] [--gap:2rem] [--main:0.75rem] md:grid-cols-[9rem_11rem_1fr] md:[--bend:6rem] md:[--commit:1.5rem] lg:[--commit:1.875rem] md:[--gap:6rem] md:[--main:2.5rem]">
      <div className="hidden md:block" />
      <Lane {...lane} />
      <div className={space}>
        <div
          data-reach=""
          className="relative transition-opacity duration-500 data-off:opacity-25 motion-reduce:transition-none"
        >
          {date && (
            <p className="mb-2 font-display text-xl leading-6 tracking-wide text-muted md:absolute md:top-0 md:-left-80 md:mb-0 md:w-36 md:text-3xl md:leading-12 lg:leading-15">
              {date}
            </p>
          )}
          {children}
        </div>
      </div>
    </Tag>
  );
}

/** Title, place and description, the same for studies and certificates. */
export function HistoryEntry({
  title,
  place,
  desc,
  children,
}: {
  title: string;
  place: string;
  desc: string;
  children?: ReactNode;
}) {
  return (
    <>
      <h3 className="max-w-[24ch] font-display text-3xl leading-none tracking-wide text-balance text-cream md:text-5xl lg:text-6xl">
        {title}
      </h3>
      <p className="mt-3 text-base text-cream md:text-lg">{place}</p>
      {children}
      <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-cream/80 md:text-lg">
        {desc}
      </p>
    </>
  );
}
