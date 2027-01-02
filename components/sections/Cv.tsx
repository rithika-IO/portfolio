import Image from "next/image";
import ArrowIcon from "@/components/ui/ArrowIcon";
import LoreLine from "@/components/ui/LoreLine";
import Logo from "@/components/ui/Logo";
import { PlaqueFrame } from "@/components/ui/Plaque";
import { SectionTitle } from "@/components/ui/Section";
import { LORE } from "@/content/lore";
import { CV } from "@/content/portfolio";

/** How every leaf lies on the table. They move apart when the mouse is on them. */
const LEAVES = [
  "-rotate-2 group-hover/cv:-translate-x-3 group-hover/cv:-rotate-4",
  "translate-x-[16%] translate-y-[3%] rotate-4 group-hover/cv:translate-x-[27%] group-hover/cv:rotate-7",
] as const;

/** The CV as two leaves in the colours of the site, sealed with the logo. */
export default function Cv() {
  const [front, back] = CV.pages;

  return (
    <section id="cv" data-line-avoid="" className="scroll-mt-20 overflow-x-clip">
      <div className="mx-auto grid max-w-7xl items-center gap-x-10 gap-y-16 px-6 py-20 md:grid-cols-2 md:py-32">
        <div>
          <LoreLine className="mb-5">{LORE.cv}</LoreLine>
          <SectionTitle>CV</SectionTitle>
          <p className="mt-8 max-w-[38ch] text-lg leading-relaxed text-bone/85 md:text-xl">
            {CV.text}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-5">
            <a
              href={CV.href}
              target="_blank"
              className="rounded-xs bg-red px-5 py-3 font-display text-xl leading-none tracking-wide text-void transition-colors hover:bg-bone focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone"
            >
              Open the CV <ArrowIcon />
            </a>
            <a
              href={CV.href}
              download
              className="rounded-xs text-base text-bone underline decoration-red/60 underline-offset-4 transition-colors hover:text-red focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red md:text-lg"
            >
              Download the PDF
            </a>
          </div>
          <p className="mt-7 max-w-[44ch] text-sm leading-relaxed text-muted">{CV.note}</p>
        </div>

        {/* The same link again for the mouse. The one above is enough to tab to.
            From a tablet on, the line of the history runs under the leaves. */}
        <a
          href={CV.href}
          target="_blank"
          tabIndex={-1}
          aria-hidden="true"
          data-cursor="Open the CV"
          data-line-under=""
          className="group/cv relative mx-auto block aspect-[1/1.414] w-[72%] max-w-md md:order-first md:mx-0 md:w-[76%]"
        >
          {[back, front].map((page) => (
            <span
              key={page}
              className={`absolute inset-0 transition-transform duration-500 ease-out motion-reduce:transition-none ${LEAVES[page === front ? 0 : 1]}`}
            >
              <PlaqueFrame />
              <Image
                src={page}
                alt=""
                width={1000}
                height={1414}
                sizes="(min-width: 768px) 28rem, 72vw"
                className={`absolute inset-3.5 h-[calc(100%-1.75rem)] w-[calc(100%-1.75rem)] object-cover mix-blend-lighten ${page === front ? "" : "opacity-60"}`}
              />
            </span>
          ))}
          <span className="absolute -bottom-7 -left-7 size-24 -rotate-12 rounded-full bg-void transition-transform duration-700 ease-out group-hover/cv:rotate-48 motion-reduce:transition-none md:size-28">
            <Logo className="size-full" />
          </span>
        </a>
      </div>
    </section>
  );
}
