import type { ReactNode } from "react";

/** A short line of the story, in the lettering of an old book. */
export default function LoreLine({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      className={`font-gothic text-[clamp(1.75rem,2.7vw,2.5rem)] leading-none text-brass ${className}`.trim()}
    >
      {children}
    </p>
  );
}
