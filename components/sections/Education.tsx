import HistoryRow, { HistoryEntry } from "@/components/git-history/HistoryRow";
import { SectionLabel } from "@/components/ui/Section";
import { EDUCATION } from "@/content/portfolio";

/** The main branch of the Git history, oldest first. */
export default function Education() {
  return (
    <section id="education" className="scroll-mt-28">
      <div className="pb-14 md:pb-20">
        <SectionLabel label="Education" color="orange" />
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
