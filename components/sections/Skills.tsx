import EnergyLevels, { type Level } from "@/components/skills/EnergyLevels";
import { PROJECTS, SKILLS } from "@/content/portfolio";

/** Repeated over the categories in the order of SKILLS. */
const LEVEL_COLORS: readonly Level["color"][] = [
  "cyan",
  "red",
  "violet",
  "brass",
  "bone",
];

export default function Skills() {
  return (
    <section id="skills" className="scroll-mt-16 bg-void">
      <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
        <div className="mb-12 md:mb-16 lg:flex lg:items-end lg:justify-between lg:gap-16">
          <h2 className="font-display text-[clamp(4.5rem,13vw,11rem)] leading-[0.82] text-bone uppercase">
            Skills
          </h2>
          <p className="mt-6 max-w-[44ch] text-base leading-relaxed text-bone/85 md:text-lg lg:mt-0">
            Light lifts an electron to the next energy level. Choose a skill to
            see it jump, and which projects use it.
            <span className="hidden lg:inline">
              {" "}
              The lines on the left show the real spacing of the levels in
              hydrogen.
            </span>
          </p>
        </div>
        <EnergyLevels
          levels={SKILLS.map(({ title, items }, index) => ({
            title,
            color: LEVEL_COLORS[index % LEVEL_COLORS.length],
            skills: items,
          }))}
          projects={PROJECTS.map(({ title, uses }) => ({ title, uses }))}
        />
      </div>
    </section>
  );
}
