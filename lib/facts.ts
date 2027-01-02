import {
  ABOUT,
  ACHIEVEMENTS,
  CONTACT,
  CV,
  EDUCATION,
  FROM_COURSES,
  PROJECTS,
  SKILLS,
  SOCIALS,
} from "@/content/portfolio";

const SUMMARY =
  "Reliable by design. Rithika Mandiv is a Software Engineering undergraduate at Informatics Institute of Technology (University of Westminster), based in Colombo, Sri Lanka. He works in backend development, AI and machine learning, with a focus on reliable systems. He has a growing interest in DevOps: his projects use Docker, CI/CD pipelines with GitHub Actions and automated releases, and he has completed a course on Kubernetes. He also builds full-stack web applications, and is passionate about LLM applications, retrieval-augmented generation (RAG) and agentic AI workflows.";

const section = (title: string, lines: readonly string[]) =>
  [`## ${title}`, ...lines].join("\n");

/**
 * Everything the site says about Rithika, as Markdown. This is the only place
 * that turns the content into text for machines, so /llms.txt and the answers
 * of the helper can never say different things.
 */
export const FACTS = [
  "# Rithika Mandiv",
  `> ${SUMMARY}`,
  `${ABOUT.focus} ${ABOUT.range} ${ABOUT.community}`,
  ABOUT.quality,
  `${CONTACT.openTo} ${CONTACT.bestWay}`,
  section(
    "Projects",
    PROJECTS.flatMap(({ title, year, github, desc, points, stack }) => [
      `- ${github ? `[${title}](${github})` : title} (${year}): ${desc}`,
      ...points.map((point) => `  - ${point}`),
      ...stack.map(
        ({ part, items }) => `  - ${part}: ${items.join(", ")}`,
      ),
    ]),
  ),
  section(
    "Skills",
    SKILLS.map(({ title, items }) => {
      const names = items.map((item) =>
        FROM_COURSES.includes(item) ? `${item} (studied in a course)` : item,
      );
      return `- ${title}: ${names.join(", ")}`;
    }),
  ),
  section(
    "Education",
    EDUCATION.map(
      ({ title, place, date, desc }) => `- ${title}, ${place} (${date}): ${desc}`,
    ),
  ),
  section(
    "Certificates",
    ACHIEVEMENTS.map(
      ({ title, place, date, status, desc }) =>
        `- ${title}, ${place} (${status}, ${date}): ${desc}`,
    ),
  ),
  section("Links", [
    "- Website: https://rithikamandiv.me",
    `- CV: https://rithikamandiv.me${CV.href}`,
    ...SOCIALS.map(
      ({ label, href }) => `- ${label}: ${href.replace(/^mailto:/, "")}`,
    ),
  ]),
].join("\n\n");
