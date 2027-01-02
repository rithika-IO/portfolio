import type { ReactNode } from "react";
import Lane, { type LaneProps } from "./Lane";

interface HistoryRowProps extends LaneProps {
  as?: "div" | "li";
  date?: string;
  children: ReactNode;
}

/**
 * One row: the date, the line and the content. The custom properties place the
 * line, so it always agrees with the text beside it.
 */
export default function HistoryRow({
  as: Tag = "li",
  date,
  children,
  ...lane
}: HistoryRowProps) {
  // A strand needs room for the bend before and after its content.
  const space = lane.branch
    ? "pt-(--bend) pb-[calc(var(--bend)+1rem)]"
    : lane.isLast
      ? ""
      : "pb-16 md:pb-24";

  return (
    <Tag className="grid grid-cols-[5.25rem_1fr] [--bend:4rem] [--gap:1.375rem] [--half:2.5rem] [--main:1.75rem] [--point:0.75rem] md:grid-cols-[8.5rem_14.5rem_1fr] md:[--bend:6rem] md:[--gap:3.5rem] md:[--half:6rem] md:[--main:6.25rem] md:[--point:1.5rem] lg:[--point:1.875rem]">
      <div className="hidden md:block" />
      <Lane {...lane} />
      <div className={space}>
        <div
          data-reach=""
          className="relative transition-opacity duration-500 data-off:opacity-25 motion-reduce:transition-none"
        >
          {date && (
            <p className="mb-2 font-display text-xl leading-6 tracking-wide text-muted md:absolute md:top-0 md:-left-92 md:mb-0 md:w-34 md:text-3xl md:leading-12 lg:leading-15">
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
      <h3 className="max-w-[24ch] font-display text-3xl leading-none tracking-wide text-balance text-bone md:text-5xl lg:text-6xl">
        {title}
      </h3>
      <p className="mt-3 text-base text-bone md:text-lg">{place}</p>
      {children}
      <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-bone/80 md:text-lg">
        {desc}
      </p>
    </>
  );
}
