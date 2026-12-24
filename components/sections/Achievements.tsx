import HistoryRow, { HistoryEntry } from "@/components/git-history/HistoryRow";
import { SectionLabel } from "@/components/ui/Section";
import { ACHIEVEMENTS } from "@/content/portfolio";

/** Certificates are branches of the same history, merged back into main. */
export default function Achievements() {
  return (
    <section id="achievements" className="scroll-mt-28">
      <HistoryRow as="div" hasCommit={false}>
        <SectionLabel label="Certificates" color="green" />
      </HistoryRow>
      <ol>
        {ACHIEVEMENTS.map((item) => (
          <HistoryRow key={item.title} date={item.date} branch={item.color}>
            <HistoryEntry {...item}>
              <span
                className={`mt-4 inline-block rounded-xs px-2.5 py-1 font-display text-base tracking-wider uppercase ${
                  item.status === "Distinction"
                    ? "bg-sticker-green text-ink"
                    : "border border-cream/25 text-cream"
                }`}
              >
                {item.status}
              </span>
            </HistoryEntry>
          </HistoryRow>
        ))}
      </ol>
      {/* Some more of main, so the last merge and HEAD stay apart. */}
      <HistoryRow as="div" hasCommit={false}>
        {null}
      </HistoryRow>
      <HistoryRow as="div" date="Now" isLast>
        <p className="font-display text-3xl leading-none tracking-wide text-cream md:text-5xl lg:text-6xl">
          HEAD, still studying
        </p>
      </HistoryRow>
    </section>
  );
}
