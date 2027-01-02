/** Size of one arch, in pixels. */
const WIDTH = 64;
const HEIGHT = 76;

/** A band of gothic window arches, as the border between two sections. */
export default function Tracery({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none block h-19 w-full text-brass ${className}`.trim()}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      <defs>
        {/* Starts in the middle, so both ends of the band look the same. */}
        <pattern id={id} x="50%" width={WIDTH} height={HEIGHT} patternUnits="userSpaceOnUse">
          <path d="M0 75V34A64 64 0 0 1 32 3A64 64 0 0 1 64 34V75" strokeWidth="1.8" strokeDasharray="0 3.6" />
          <path d="M7 75V46A26 26 0 0 1 19.500 28A26 26 0 0 1 32 46V75M32 46A26 26 0 0 1 44.500 28A26 26 0 0 1 57 46V75" strokeWidth="1.4" strokeDasharray="0 3.4" opacity="0.75" />
          <path d="M32 11.500a4.600 4.600 0 1 1 -.1 0M27 19.500a4.600 4.600 0 1 1 -.1 0M37 19.500a4.600 4.600 0 1 1 -.1 0" strokeWidth="1.3" strokeDasharray="0 2.9" opacity="0.9" />
          <path d="M0 75H64" strokeWidth="1.8" strokeDasharray="0 3.556" />
        </pattern>
        <linearGradient id={`${id}-fade`}>
          <stop stopColor="#fff" stopOpacity="0.3" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.3" />
        </linearGradient>
        <mask id={`${id}-mask`}>
          <rect width="100%" height="100%" fill={`url(#${id}-fade)`} stroke="none" />
        </mask>
      </defs>
      <rect width="100%" height={HEIGHT} fill={`url(#${id})`} stroke="none" mask={`url(#${id}-mask)`} />
    </svg>
  );
}
