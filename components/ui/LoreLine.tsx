import type { ReactNode } from "react";

/** A short line of the story, in the lettering of an old book. */
export default function LoreLine({
  as: Tag = "p",
  className = "",
  children,
}: {
  as?: "p" | "h2";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      className={`font-gothic text-[clamp(1.75rem,2.7vw,2.5rem)] leading-none text-balance text-brass ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}
