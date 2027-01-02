import type { ReactNode } from "react";
import ChannelWindow from "@/components/contact/ChannelWindow";
import ContactLamp from "@/components/contact/ContactLamp";
import Listener from "@/components/contact/Listener";
import OpenHelperButton from "@/components/helper/OpenHelperButton";
import LoreLine from "@/components/ui/LoreLine";
import { LORE } from "@/content/lore";
import { CONTACT, SOCIALS, type SocialLink } from "@/content/portfolio";

/** Email stands in the middle and is the highest, because it is the fastest way. */
const WINDOWS: readonly {
  label: SocialLink["label"];
  height: number;
  place: string;
  drawing: ReactNode;
}[] = [
  {
    label: "GitHub",
    height: 388,
    place: "",
    // A branch that comes back to its line.
    drawing: (
      <>
        <path d="M21 12V36M43 17C43 28 21 22 21 34" />
        <circle cx="21" cy="7" r="5" />
        <circle cx="21" cy="41" r="5" />
        <circle cx="43" cy="12" r="5" />
      </>
    ),
  },
  {
    label: "Email",
    height: 428,
    place: "order-first col-span-2 mx-auto w-full max-w-68 md:order-none md:col-span-1 md:max-w-none",
    // A letter with a seal.
    drawing: (
      <>
        <path d="M6 6H58V42H6ZM6 7L32 27L58 7M6 41L24 21M58 41L40 21" />
        <circle cx="32" cy="27" r="6" fill="currentColor" />
      </>
    ),
  },
  {
    label: "LinkedIn",
    height: 388,
    place: "",
    // Two rings that hold each other.
    drawing: (
      <>
        <path d="M34.500 12.500A15 15 0 1 0 38.800 21" />
        <path d="M29.500 35.500A15 15 0 1 0 25.200 27" />
      </>
    ),
  },
];

/** "rithika-IO" out of https://github.com/rithika-IO, or the address of a mail. */
const handleOf = (href: string) => href.replace(/^(mailto:|.*\/)/, "");

export default function Contact() {
  return (
    <section id="contact" className="relative mx-auto max-w-7xl scroll-mt-10 px-6">
      <ContactLamp className="pt-16 pb-24 md:pt-20 md:pb-32">
        <div className="md:flex md:items-center md:justify-between md:gap-8">
          {/* The words sit above the chain, so it never crosses them out. */}
          <div data-line-avoid="" className="relative z-20 md:w-[57%]">
            <LoreLine className="mb-5">{LORE.contact}</LoreLine>
            <h2 className="font-display text-[clamp(5rem,15vw,12rem)] leading-[0.85] tracking-wide text-bone uppercase">
              <span className="sr-only">Contact. </span>
              Let&apos;s talk
            </h2>
            <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-bone/85 md:text-xl">
              {CONTACT.openTo} {CONTACT.bestWay}
            </p>
            <OpenHelperButton className="mt-9" />
          </div>

          <Listener className="mx-auto mt-28 w-full max-w-sm md:mx-0 md:mt-0 md:w-[min(39%,31rem)] md:shrink-0" />
        </div>

        <ul className="mx-auto mt-28 grid max-w-5xl px-2 grid-cols-2 items-end gap-x-6 gap-y-12 md:mt-36 md:grid-cols-[1fr_1.16fr_1fr] md:gap-x-10 md:px-4 xl:px-0">
          {WINDOWS.map(({ label, height, place, drawing }) => {
            const social = SOCIALS.find((item) => item.label === label);
            return (
              social && (
                <li key={label} className={place}>
                  <ChannelWindow {...social} handle={handleOf(social.href)} height={height}>
                    {drawing}
                  </ChannelWindow>
                </li>
              )
            );
          })}
        </ul>
        <p className="mx-auto mt-14 text-center max-w-[52ch] text-sm leading-relaxed text-muted">
          The transmitter is tuned to 1,420 MHz, the radio frequency of
          hydrogen. The first modern search for other civilizations listened
          there in 1960.
        </p>
      </ContactLamp>
    </section>
  );
}
