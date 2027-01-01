import HistoryRow, { HistoryEntry } from "@/components/history/HistoryRow";
import { SectionTitle } from "@/components/ui/Section";
import { ACHIEVEMENTS } from "@/content/portfolio";

/** Certificates run beside the line, and then become a part of it. */
export default function Achievements() {
  return (
    <section id="achievements" className="relative scroll-mt-28">
      <HistoryRow as="div" hasPoint={false}>
        <SectionTitle size="small">Certificates</SectionTitle>
      </HistoryRow>
      <ol>
        {ACHIEVEMENTS.map((item) => (
          <HistoryRow key={item.title} date={item.date} branch={item.color}>
            <HistoryEntry {...item}>
              <span
                className={`mt-4 inline-block rounded-xs px-2.5 py-1 font-display text-base tracking-wider uppercase ${
                  item.status === "Distinction"
                    ? "bg-violet text-void"
                    : "border border-bone/25 text-bone"
                }`}
              >
                {item.status}
              </span>
            </HistoryEntry>
          </HistoryRow>
        ))}
      </ol>
      {/* Some more of the line, so the last strand can join before HEAD. */}
      <HistoryRow as="div" hasPoint={false}>
        {null}
      </HistoryRow>
      <HistoryRow as="div" date="Now" isLast>
        <p className="font-display text-3xl leading-none tracking-wide text-bone md:text-5xl lg:text-6xl">
          HEAD, still studying
        </p>
      </HistoryRow>
    </section>
  );
}
