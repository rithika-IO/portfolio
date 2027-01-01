import TestWall from "@/components/ui/TestWall";
import { ABOUT } from "@/content/portfolio";
import { TEST_SUITES } from "@/content/tests";

/** How the work is checked: the test wall, and the work with other people. */
export default function Quality() {
  return (
    <section
      aria-label="Software quality"
      className="border-t border-void bg-void"
    >
      <div className="mx-auto grid max-w-7xl gap-14 px-6 py-20 md:py-28 lg:grid-cols-2 lg:gap-20">
        <div className="flex flex-col justify-between gap-12">
          <p className="font-serif text-[clamp(1.75rem,3.1vw,3.25rem)] leading-[1.14] font-semibold tracking-tight text-pretty text-bone">
            {ABOUT.quality}
          </p>
          <p className="max-w-[34ch] text-lg leading-relaxed text-bone/85 md:text-xl">
            {ABOUT.community}
          </p>
        </div>
        <TestWall suites={TEST_SUITES} />
      </div>
    </section>
  );
}
