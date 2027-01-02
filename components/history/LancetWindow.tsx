/** Where the two frames of the window stand. */
const JAMBS = [
  "-left-px opacity-90",
  "-right-px opacity-90",
  "left-[8.5%] max-md:hidden opacity-50",
  "right-[8.5%] max-md:hidden opacity-50",
] as const;

/**
 * One tall gothic window around the line, from the first school to HEAD. Every
 * row of the history draws its own part, so the window always ends with them.
 */
export default function LancetWindow({
  hasTop,
  hasSill,
}: {
  hasTop?: boolean;
  hasSill?: boolean;
}) {
  return (
    <div className="pointer-events-none absolute inset-y-0 left-[calc(var(--main)-var(--half))] w-[calc(var(--half)*2)] text-brass">
      {JAMBS.map((place) => (
        <span key={place} className={`lancet-jamb absolute inset-y-0 w-[3px] ${place}`} />
      ))}
      {hasTop && (
        <svg
          viewBox="0 0 164 142"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          className="absolute bottom-full left-0 w-full overflow-visible *:[vector-effect:non-scaling-stroke]"
        >
          <path d="M0.500 142A163 163 0 0 1 82 0.800A163 163 0 0 1 163.500 142" strokeWidth="2" strokeDasharray="0 5" opacity="0.9" />
          <path d="M14.500 142A135 135 0 0 1 82 25A135 135 0 0 1 149.500 142" strokeWidth="1.7" strokeDasharray="0 5" opacity="0.5" className="max-md:hidden" />
          {/* Three lights in a small round one. */}
          <path d="M82 47a16 16 0 1 1 -.1 0" strokeWidth="1.8" strokeDasharray="0 3.400" />
          <path d="M82 50a6.200 6.200 0 1 1 -.1 0M75 62a6.200 6.200 0 1 1 -.1 0M89 62a6.200 6.200 0 1 1 -.1 0" strokeWidth="1.5" strokeDasharray="0 2.900" opacity="0.8" />
          {/* The capitals, where the arch begins. */}
          <path d="M-12 136H26M-9 142H23M-6 148H20M138 136H176M141 142H173M144 148H170" strokeWidth="2" strokeDasharray="0 4.500" />
        </svg>
      )}
      {hasSill && (
        <svg
          viewBox="0 0 164 20"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          className="absolute top-full left-0 w-full overflow-visible *:[vector-effect:non-scaling-stroke]"
        >
          <path d="M-4 1H168M-9 7H173M-14 13H178" strokeWidth="2" strokeDasharray="0 4.500" opacity="0.9" />
        </svg>
      )}
    </div>
  );
}
