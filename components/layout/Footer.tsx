import Signature from "@/components/ui/Signature";
import ArrowIcon from "@/components/ui/ArrowIcon";
import LoreLine from "@/components/ui/LoreLine";
import { LORE } from "@/content/lore";
import FooterGalaxy from "./FooterGalaxy";
import LastHuman from "./LastHuman";

/** Starts dark, with one sentence lit. Then a galaxy comes on around the last human. */
export default function Footer() {
  return (
    <footer className="relative flex min-h-svh flex-col bg-void">
      <FooterGalaxy />
      <LastHuman />

      <div className="relative flex grow flex-col items-center justify-between gap-44 px-6 md:gap-60 pt-24 text-center">
        <p
          data-words=""
          className="font-display text-[22vw] leading-[0.86] tracking-wide text-bone uppercase [text-shadow:0_0_0.18em_var(--void),0_0_0.45em_var(--void)] md:text-[min(10vw,16svh,9.5rem)]"
        >
          <span className="block md:inline">Reliable</span>{" "}
          <span className="block md:inline">by design.</span>
        </p>
        {/* On the back of its cloak. */}
        <div data-cloak="">
          <LoreLine className="max-w-[13ch] leading-[1.1]! text-balance">
            {LORE.ending}
          </LoreLine>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-6 pt-6 pb-10 md:pr-40 min-[105rem]:pr-6">
        <div
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4"
        >
          <Signature className="inline-block -rotate-4 text-4xl leading-none select-none md:text-5xl" />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:gap-x-6">
            <p className="font-display text-sm tracking-wider text-muted uppercase">
              &copy; {new Date().getFullYear()} Rithika Mandiv
            </p>
            <a
              href="#home"
              data-cursor="Go up"
              className="rounded-xs text-sm text-bone underline decoration-red/60 underline-offset-4 transition hover:text-red hover:decoration-red focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red"
            >
              Back to top <ArrowIcon direction="up" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
