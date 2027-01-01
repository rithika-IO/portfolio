import TestWall from "@/components/ui/TestWall";
import { ABOUT } from "@/content/portfolio";
import { TEST_SUITES } from "@/content/tests";

/** How the work is checked: one square for every automated test. */
export default function Quality() {
  return (
    <section
      aria-label="Software quality"
      className="border-t border-void bg-void"
    >
      <div className="mx-auto grid max-w-7xl gap-14 px-6 py-20 md:py-28 lg:grid-cols-2 lg:gap-20">
        <p className="font-serif text-[clamp(1.75rem,3.1vw,3.25rem)] leading-[1.14] font-semibold tracking-tight text-pretty text-bone">
          {ABOUT.quality}
        </p>
        <TestWall suites={TEST_SUITES} />
      </div>
    </section>
  );
}
