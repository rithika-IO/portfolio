import HistoryRow, { HistoryEntry } from "@/components/history/HistoryRow";
import { SectionTitle } from "@/components/ui/Section";
import { EDUCATION, RECORD } from "@/content/portfolio";

/** The start of the line, oldest first. */
export default function Education() {
  return (
    <section id="education" className="relative scroll-mt-28">
      <p className="max-w-[24ch] font-serif text-2xl leading-snug text-balance text-muted md:max-w-none md:text-3xl">
        {RECORD}
      </p>
      <div className="mt-5 pb-28 md:mt-7 md:pb-44">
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
