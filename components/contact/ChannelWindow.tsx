import type { ReactNode } from "react";
import ArrowIcon from "@/components/ui/ArrowIcon";

/** Width of the drawing. The height comes from `height`. */
const WIDTH = 300;
/** Height of the arch, and the radius of its two sides. */
const RISE = 222;
const RADIUS = (150 ** 2 + RISE ** 2) / WIDTH;

/** The frame: a steep pointed arch out of two arcs. */
const frame = (floor: number) =>
  `M0 ${floor}V${RISE}A${RADIUS} ${RADIUS} 0 0 1 150 0A${RADIUS} ${RADIUS} 0 0 1 300 ${RISE}V${floor}`;

/** The glass inside of it, with three round parts at the top. */
const glass = (floor: number) =>
  `M13 ${floor}V${RISE}A72 72 0 0 1 76 126A82 82 0 0 1 150 25A82 82 0 0 1 224 126A72 72 0 0 1 287 ${RISE}V${floor}`;

interface ChannelWindowProps {
  label: string;
  /** What the link leads to, in short: an address or a name. */
  handle: string;
  href: string;
  external?: boolean;
  /** Height of the window when it is 300 wide. */
  height: number;
  /** A small drawing in a box of 64 by 48. */
  children: ReactNode;
}

/**
 * One way to reach me, as a window in the wall. The lamp of ContactLamp hangs
 * inside of the arch, and its light falls down on the words.
 */
export default function ChannelWindow({
  label,
  handle,
  href,
  external,
  height,
  children,
}: ChannelWindowProps) {
  const lightId = `light-${label.toLowerCase()}`;
  const floor = height - 14;

  return (
    <a
      href={href}
      data-window=""
      data-cursor={external ? "Open profile" : "Say hi"}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      style={{ aspectRatio: `${WIDTH} / ${height}` }}
      className="group/window @container relative flex flex-col justify-end text-center text-bone focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-bone"
    >
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        className="absolute inset-0 size-full overflow-visible text-brass"
      >
        <defs>
          <radialGradient
            id={lightId}
            gradientUnits="userSpaceOnUse"
            cx="150"
            cy="75"
            r={height * 0.95}
          >
            <stop offset="0" stopColor="var(--brass)" stopOpacity="0.62" />
            <stop offset="0.4" stopColor="var(--brass)" stopOpacity="0.24" />
            <stop offset="1" stopColor="var(--brass)" stopOpacity="0.05" />
          </radialGradient>
        </defs>
        <path d={`${frame(floor)}Z`} fill="var(--void)" stroke="none" />
        <path d={`${glass(floor)}Z`} fill="var(--panel)" stroke="none" />
        <path
          d={`${glass(floor)}Z`}
          fill={`url(#${lightId})`}
          stroke="none"
          className="opacity-0 transition-opacity duration-500 group-data-lit/window:opacity-100 group-data-lit/window:delay-200"
        />
        <path d={frame(floor)} strokeWidth="2.200" />
        <path d={glass(floor)} strokeWidth="2.400" strokeDasharray="0 5" strokeOpacity="0.85" />
        <path d="M76 126h0M224 126h0" strokeWidth="8" />
        <circle cx="150" cy="-5" r="4" fill="var(--void)" strokeWidth="2" />
        {/* The stones that carry the arch, and the sill. */}
        <path d={`M-4 ${RISE}H15M285 ${RISE}H304M-4 ${RISE + 7}H15M285 ${RISE + 7}H304`} strokeWidth="2" />
        <path d={`M-5 ${floor}H305M-9 ${floor + 7}H309`} strokeWidth="2" />
        <path d={`M-9 ${floor + 13}H309`} strokeWidth="2.400" strokeDasharray="0 5.500" strokeOpacity="0.75" />
      </svg>

      <span className="relative flex flex-col items-center px-[9cqw] pb-[13cqw]">
        <svg
          viewBox="0 0 64 48"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mb-[4cqw] w-[25cqw] max-w-22 text-brass transition-colors duration-300 group-data-lit/window:text-bone"
        >
          {children}
        </svg>
        <span className="font-display text-[clamp(1.75rem,19cqw,4.25rem)] leading-none tracking-wide uppercase">
          {label}
        </span>
        <span className="mt-[2cqw] flex items-center gap-1 text-sm whitespace-nowrap sm:gap-1.5 md:text-base">
          <span className="underline decoration-brass/0 underline-offset-4 transition-colors group-hover/window:decoration-brass">
            {handle}
          </span>
          <ArrowIcon direction={external ? "up-right" : "right"} className="shrink-0 text-brass" />
        </span>
      </span>
    </a>
  );
}
