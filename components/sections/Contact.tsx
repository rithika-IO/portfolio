import AskPanel from "@/components/contact/AskPanel";
import ContactCable from "@/components/contact/ContactCable";
import ArrowIcon from "@/components/ui/ArrowIcon";
import { READY_ANSWERS } from "@/content/answers";
import { CONTACT, SOCIALS } from "@/content/portfolio";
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
          <div data-line-avoid="" className="relative z-20 md:w-3/5">
            <h2 className="font-display text-[clamp(5rem,15vw,12rem)] leading-[0.85] tracking-wide text-bone uppercase">
              <span className="sr-only">Contact. </span>
              Let&apos;s talk
            </h2>
            <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-bone/85 md:text-xl">
              {CONTACT.openTo} {CONTACT.bestWay}
            </p>
            <AskPanel answers={READY_ANSWERS} className="mt-12 md:mt-14" />
          </div>

          {/* The transmitter. The line comes in above, the cable goes out below. */}
          <div
            data-beacon=""
            aria-hidden="true"
            className="relative mt-36 mr-4 ml-auto h-60 w-48 md:mt-0 md:mr-[5%] md:h-88 md:w-72 lg:mr-[7%]"
          >
            <span data-line-end="" className="absolute top-0 left-1/2 size-0" />
            <span data-cable-start="" className="absolute bottom-0 left-1/2 size-0" />
            <canvas className="pointer-events-none absolute top-1/2 left-1/2 max-w-none -translate-1/2" />
          </div>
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
