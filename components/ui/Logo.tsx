import { useId } from "react";
import {
  GEAR,
  GEAR_LIGHT,
  LETTERS,
  LETTERS_HEIGHT,
  LETTERS_TOP,
  LETTER_WIDTH,
} from "@/lib/logo";
import { PALETTE } from "@/lib/theme";

/** The RW logo: the letters inside a gear. */
export default function Logo({ className }: { className?: string }) {
  const id = useId();

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient
          id={`${id}light`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2="100"
          y1="0"
          y2="0"
        >
          {GEAR_LIGHT.map(({ at, color }) => (
            <stop key={at} offset={at} stopColor={PALETTE[color]} />
          ))}
        </linearGradient>
        <clipPath id={`${id}cut`}>
          <rect y={LETTERS_TOP} width="100" height={LETTERS_HEIGHT} />
        </clipPath>
      </defs>
      <path d={GEAR} fill={`url(#${id}light)`} fillRule="evenodd" />
      <g clipPath={`url(#${id}cut)`}>
        <path
          d={LETTERS}
          fill="none"
          stroke={PALETTE.bone}
          strokeWidth={LETTER_WIDTH}
          strokeMiterlimit="8"
        />
      </g>
    </svg>
  );
}
