import TestSwarm from "@/components/tests/TestSwarm";
import { LORE } from "@/content/lore";
import { ABOUT } from "@/content/portfolio";
import { TEST_SUITES } from "@/content/tests";

/** How the work is checked: one light for every automated test. */
export default function Quality() {
  return (
    <section
      id="tests"
      aria-label="Software quality"
      className="overflow-hidden border-t border-void bg-void"
    >
      <TestSwarm lore={LORE.tests} statement={ABOUT.quality} suites={TEST_SUITES} />
    </section>
  );
}
