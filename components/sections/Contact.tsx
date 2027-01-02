import AskPanel from "@/components/contact/AskPanel";
import ContactCable from "@/components/contact/ContactCable";
import Listener from "@/components/contact/Listener";
import LoreLine from "@/components/ui/LoreLine";
import ArrowIcon from "@/components/ui/ArrowIcon";
import { READY_ANSWERS } from "@/content/answers";
import { LORE } from "@/content/lore";
import { CONTACT, SOCIALS } from "@/content/portfolio";
import { canAsk } from "@/lib/ask/model";
import type { Accent } from "@/lib/theme";

/** Every card is a channel with its own colour, in this order. */
const CHANNELS = [
  {
    color: "red",
    style:
      "border-red bg-red pointer-fine:border-red/45 pointer-fine:hover:border-red pointer-fine:hover:bg-red pointer-fine:focus-visible:border-red pointer-fine:focus-visible:bg-red",
  },
  {
    color: "violet",
    style:
      "border-violet bg-violet pointer-fine:border-violet/45 pointer-fine:hover:border-violet pointer-fine:hover:bg-violet pointer-fine:focus-visible:border-violet pointer-fine:focus-visible:bg-violet",
  },
  {
    color: "cyan",
    style:
      "border-cyan bg-cyan pointer-fine:border-cyan/45 pointer-fine:hover:border-cyan pointer-fine:hover:bg-cyan pointer-fine:focus-visible:border-cyan pointer-fine:focus-visible:bg-cyan",
  },
] as const satisfies readonly { color: Accent; style: string }[];

const CONTACT_SOCIALS = [
  ...SOCIALS.filter((s) => !s.external),
  ...SOCIALS.filter((s) => s.external),
];

export default function Contact() {
  return (
    <section id="contact" className="relative mx-auto max-w-7xl scroll-mt-10 px-6">
      <ContactCable className="pt-16 pb-24 md:pt-20 md:pb-32">
        <div className="md:flex md:items-center md:justify-between md:gap-8">
          {/* The words sit above the cable, so it never crosses them out. */}
          <div data-line-avoid="" className="relative z-20 md:w-[57%]">
            <LoreLine className="mb-5">{LORE.contact}</LoreLine>
            <h2 className="font-display text-[clamp(5rem,15vw,12rem)] leading-[0.85] tracking-wide text-bone uppercase">
              <span className="sr-only">Contact. </span>
              Let&apos;s talk
            </h2>
            <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-bone/85 md:text-xl">
              {CONTACT.openTo} {CONTACT.bestWay}
            </p>
            <AskPanel
              answers={READY_ANSWERS}
              hasAi={canAsk()}
              emailHref={CONTACT_SOCIALS[0].href}
              className="mt-12 md:mt-14"
            />
          </div>

          <Listener className="mx-auto mt-28 w-full max-w-sm md:mx-0 md:mt-0 md:w-[min(39%,31rem)] md:shrink-0" />
        </div>

        <ul className="mt-24 grid grid-cols-1 gap-6 md:mt-32 md:grid-cols-3">
          {CONTACT_SOCIALS.map((social, index) => {
            const { color, style } = CHANNELS[index % CHANNELS.length];
            return (
              <li key={social.href}>
                {/* With a mouse the cards are off until the cable powers them. */}
                <a
                  href={social.href}
                  data-socket={color}
                  data-cursor={social.external ? "Open profile" : "Say hi"}
                  {...(social.external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className={`relative flex min-h-36 items-end justify-between gap-4 rounded-xl border-2 p-6 text-void transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone md:min-h-44 pointer-fine:bg-panel pointer-fine:text-bone pointer-fine:hover:text-void pointer-fine:hover:delay-250 pointer-fine:focus-visible:text-void pointer-fine:focus-visible:delay-250 ${style}`}
                >
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 left-1/2 flex h-4 w-14 -translate-x-1/2 justify-center gap-3 rounded-b-lg bg-void pt-1"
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
            );
          })}
        </ul>
        <p className="mt-8 max-w-[52ch] text-sm leading-relaxed text-muted">
          The transmitter is tuned to 1,420 MHz, the radio frequency of
          hydrogen. The first modern search for other civilizations listened
          there in 1960.
        </p>
      </ContactCable>
    </section>
  );
}
