import { ABOUT } from "@/content/portfolio";

/**
 * The first half of About: one full screen, reached through the headline. It
 * has no id, because HeroFlight owns the #about anchor. Quality continues it.
 */
export default function About() {
  return (
    <section
      aria-labelledby="about-title"
      className="flex flex-col justify-center bg-sticker-teal text-ink lg:min-h-svh"
    >
      <div
        data-flight-content=""
        className="mx-auto w-full max-w-7xl px-6 py-20 lg:pt-28 lg:pb-12"
      >
        <h2
          id="about-title"
          className="inline-block -rotate-2 rounded-lg bg-ink px-4 py-1.5 font-display text-3xl tracking-wide text-cream uppercase md:px-5 md:py-2 md:text-5xl"
        >
          About
        </h2>
        <p className="mt-8 font-serif text-[clamp(2rem,4.7vw,4.75rem)] leading-[1.08] font-semibold tracking-tight text-pretty lg:mt-10">
          {ABOUT.focus}
        </p>
        <p className="mt-8 max-w-[38ch] text-lg leading-relaxed md:text-2xl lg:mt-10 lg:ml-auto">
          {ABOUT.range}
        </p>
      </div>
    </section>
  );
}
