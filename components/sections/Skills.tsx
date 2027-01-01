import PatchPanel, { type PatchGroup } from "@/components/ui/PatchPanel";
import Section from "@/components/ui/Section";
import { PROJECTS, SKILLS } from "@/content/portfolio";

/** Cable colours, repeated over the categories in the order of SKILLS. */
const GROUP_COLORS: readonly PatchGroup["color"][] = [
  "cyan",
  "brass",
  "red",
  "violet",
  "bone",
];

export default function Skills() {
  return (
    <Section id="skills" label="Skills" color="brass">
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
