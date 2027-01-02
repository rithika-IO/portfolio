import LoreLine from "@/components/ui/LoreLine";
import { LORE } from "@/content/lore";
import { ABOUT } from "@/content/portfolio";

/**
 * One full screen inside the atom, reached through the headline. It has no id,
 * because Opening owns the #about anchor.
 */
export default function About() {
  return (
    <section
      aria-labelledby="about-title"
      className="relative px-6 py-20 text-bone live:flex live:h-full live:items-start live:pt-[max(12svh,5.75rem)] live:pb-0 live:md:items-center live:md:px-[6vw] live:md:pt-16"
    >
      <h2 id="about-title" className="sr-only">
        About
      </h2>
      <div
        data-about-content=""
        className="max-w-2xl origin-left live:md:w-[52%] live:md:max-w-4xl"
      >
        <LoreLine className="mb-4 md:mb-6 live:[@media(max-height:700px)]:hidden">
          {LORE.about}
        </LoreLine>
        <p className="font-serif text-[clamp(1.7rem,3.3vw,3.5rem)] leading-[1.14] tracking-tight text-balance">
          {ABOUT.focus}
        </p>
        <p className="mt-6 max-w-[44ch] text-base leading-relaxed text-bone/85 md:mt-8 md:text-xl">
          {ABOUT.range}
        </p>
        <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-bone/85 md:mt-5 md:text-xl">
          {ABOUT.community}
        </p>
      </div>
      <p
        data-about-note=""
        className="absolute bottom-[5svh] left-[6vw] hidden w-[min(36%,20rem)] text-sm leading-relaxed text-muted live:[@media(min-height:760px)]:block max-md:live:left-6 max-md:live:w-auto"
      >
        {ABOUT.atom}
      </p>
    </section>
  );
}
