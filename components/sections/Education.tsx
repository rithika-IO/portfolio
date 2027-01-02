import HistoryRow, { HistoryEntry } from "@/components/history/HistoryRow";
import LoreLine from "@/components/ui/LoreLine";
import { SectionTitle } from "@/components/ui/Section";
import { EDUCATION, RECORD } from "@/content/portfolio";

/** The start of the line, oldest first. */
export default function Education() {
  return (
    <section id="education" className="relative scroll-mt-28">
      <LoreLine className="max-w-[20ch] leading-[1.15]! text-balance md:max-w-none">
        {RECORD}
      </LoreLine>
      <div className="mt-5 pb-28 md:mt-7 md:pb-54">
        <SectionTitle>Education</SectionTitle>
      </div>
      <ol>
        {EDUCATION.toReversed().map((item, index) => (
          <HistoryRow key={item.title} date={item.date} isFirst={index === 0}>
            <HistoryEntry {...item} />
          </HistoryRow>
        ))}
      </ol>
    </section>
  );
}
