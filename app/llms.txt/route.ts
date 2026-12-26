import {
  ABOUT,
  ACHIEVEMENTS,
  EDUCATION,
  PROJECTS,
  SKILLS,
  SOCIALS,
} from "@/content/portfolio";

export const dynamic = "force-static";

export function GET() {
  const projectsSection = [
    "## Projects",
    ...PROJECTS.map((p) =>
      p.github
        ? `- [${p.title}](${p.github}): ${p.desc}`
        : `- ${p.title}: ${p.desc}`,
    ),
  ].join("\n");

  const skillsSection = [
    "## Skills",
    ...SKILLS.map((s) => `- ${s.title}: ${s.items.join(", ")}`),
  ].join("\n");

  const educationSection = [
    "## Education",
    ...EDUCATION.map((e) => `- ${e.title}, ${e.place} (${e.date})`),
  ].join("\n");

  const certificatesSection = [
    "## Certificates",
    ...ACHIEVEMENTS.map((a) => `- ${a.title}, ${a.place} (${a.status})`),
  ].join("\n");

  const linksSection = [
    "## Links",
    "- Website: https://rithikamandiv.me",
    ...SOCIALS.map(
      (s) => `- ${s.label}: ${s.href.replace(/^mailto:/, "")}`,
    ),
  ].join("\n");

  const body =
    [
      "# Rithika Mandiv",
      "> Reliable by design. Rithika Mandiv is a Software Engineering undergraduate at Informatics Institute of Technology (University of Westminster), based in Colombo, Sri Lanka. He works in backend development, AI and machine learning, with a focus on reliable systems. He also builds full-stack web applications, and is currently studying LLM applications, retrieval-augmented generation (RAG) and agentic AI workflows.",
      `${ABOUT.focus} ${ABOUT.range}`,
      `${ABOUT.quality} ${ABOUT.membership}`,
      projectsSection,
      skillsSection,
      educationSection,
      certificatesSection,
      linksSection,
    ].join("\n\n") + "\n";

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
}

