import ContactCable from "@/components/contact/ContactCable";
import ArrowIcon from "@/components/ui/ArrowIcon";
import { SectionLabel } from "@/components/ui/Section";
import { SOCIALS } from "@/content/portfolio";

const CONTACT_SOCIALS = [
  ...SOCIALS.filter((s) => !s.external),
  ...SOCIALS.filter((s) => s.external),
];

export default function Contact() {
  return (
    <section id="contact" className="mx-auto max-w-7xl px-6">
      <ContactCable className="border-t border-bone/15 pt-24 pb-20 md:pt-28 md:pb-28">
        {/* The words sit above the cable, so it never crosses them out. */}
        <div data-cable-free="" className="relative z-20 w-fit">
          <SectionLabel label="Contact" color="cyan" />
          <h3 className="mt-8 font-display text-[clamp(5rem,15vw,12rem)] leading-[0.85] tracking-wide text-bone">
            LET&apos;S TALK
          </h3>
          <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-bone/85 md:text-xl">
            I&apos;m open to internships, collaborations and interesting
            projects. The fastest way to reach me is email.
          </p>
        </div>

        <ul className="mt-24 grid grid-cols-1 gap-6 md:mt-28 md:grid-cols-3">
          {CONTACT_SOCIALS.map((social) => (
            <li key={social.href}>
              {/* With a mouse the cards are off until the cable powers them. */}
              <a
                href={social.href}
                data-socket=""
                data-cursor={social.external ? "Open profile" : "Say hi"}
                {...(social.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="relative flex min-h-36 items-end justify-between gap-4 rounded-xl border-2 border-red bg-red p-6 text-void transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone md:min-h-44 pointer-fine:bg-void pointer-fine:text-bone pointer-fine:hover:bg-red pointer-fine:hover:text-void pointer-fine:hover:delay-250 pointer-fine:focus-visible:bg-red pointer-fine:focus-visible:text-void pointer-fine:focus-visible:delay-250"
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 left-1/2 flex h-4 w-14 -translate-x-1/2 justify-center gap-3 rounded-b-lg bg-panel pt-1"
                >
                  <span className="h-2 w-1.5 rounded-full bg-bone/50" />
                  <span className="h-2 w-1.5 rounded-full bg-bone/50" />
                </span>
                <span>
                  <span className="block font-display text-4xl leading-none tracking-wide uppercase md:text-5xl">
                    {social.label}
                  </span>
                  <span className="mt-2 block text-base">
                    {social.contactLabel ?? social.label}
                  </span>
                </span>
                <ArrowIcon
                  direction={social.external ? "up-right" : "right"}
                  className="shrink-0 text-3xl"
                />
              </a>
            </li>
          ))}
        </ul>
      </ContactCable>
    </section>
  );
}
