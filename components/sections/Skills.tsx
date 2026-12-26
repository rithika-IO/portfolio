import PatchPanel, { type PatchGroup } from "@/components/ui/PatchPanel";
import Section from "@/components/ui/Section";
import { PROJECTS, SKILLS } from "@/content/portfolio";

/** One cable colour per category, in the order of SKILLS. */
const GROUP_COLORS: readonly PatchGroup["color"][] = [
  "teal",
  "orange",
  "coral",
  "blue",
  "pink",
  "green",
  "cream",
  "yellow",
];

export default function Skills() {
  return (
    <Section id="skills" label="Skills" color="yellow">
      <PatchPanel
        groups={SKILLS.map(({ title, items }, index) => ({
          title,
          color: GROUP_COLORS[index % GROUP_COLORS.length],
          skills: items,
        }))}
        projects={PROJECTS.map(({ title, uses }) => ({ title, uses }))}
      />
    </Section>
  );
}
