import {
  ABOUT,
  CONTACT,
  EDUCATION,
  PROJECTS,
  SKILLS,
  SOCIALS,
} from "@/content/portfolio";

export interface ReadyAnswer {
  question: string;
  answer: string;
  link: { href: string; label: string };
}

const list = (items: readonly string[]) =>
  new Intl.ListFormat("en-GB", { type: "conjunction" }).format(items);

const featured = PROJECTS.filter((project) => project.scene);
const testing = SKILLS.find(({ title }) => title === "Testing")?.items ?? [];
const email = SOCIALS.find(({ href }) => href.startsWith("mailto:"));
const [degree] = EDUCATION;

/**
 * Questions that visitors can pick in the helper. The answers are put together
 * from the rest of the content, so they stay correct when that changes, and
 * they work without any outside service. Keep every question short enough for
 * one line on a phone.
 */
export const READY_ANSWERS: readonly ReadyAnswer[] = [
  {
    question: "What have you built?",
    answer: `${PROJECTS.length} projects so far. The featured ones are ${list(featured.map(({ title }) => title))}.`,
    link: { href: "#projects", label: "See the projects" },
  },
  {
    question: "What are you best at?",
    answer: `${ABOUT.focus} ${ABOUT.range}`,
    link: { href: "#skills", label: "See the skills" },
  },
  {
    question: "How do you test your work?",
    answer: `${ABOUT.quality} The tools I use for it include ${list(testing)}.`,
    link: { href: "#tests", label: "See every test" },
  },
  {
    question: "What are you studying?",
    answer: `${degree.title} at ${degree.place}. ${ABOUT.community}`,
    link: { href: "#education", label: "See the education" },
  },
  {
    question: "Are you open to internships?",
    answer: `Yes. ${CONTACT.openTo} ${CONTACT.bestWay}`,
    link: { href: email?.href ?? "#contact", label: "Send an email" },
  },
];
