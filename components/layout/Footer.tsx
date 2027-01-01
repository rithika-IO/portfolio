import Signature from "@/components/ui/Signature";
import ArrowIcon from "@/components/ui/ArrowIcon";
import FooterLights from "./FooterLights";

/** Starts dark, with one sentence lit. Then the servers come on around it. */
export default function Footer() {
  return (
    <footer className="relative flex min-h-svh flex-col bg-void">
      <FooterLights />

      <div className="relative flex grow items-center justify-center px-6 pt-20">
        <p
          data-keep-clear=""
          className="font-display text-[26vw] leading-[0.86] tracking-wide text-bone uppercase [text-shadow:0_0_0.5em_color-mix(in_srgb,var(--red)_45%,transparent)] md:text-[min(11.5vw,11rem)]"
        >
          <span className="block md:inline">Reliable</span>{" "}
          <span className="block md:inline">by</span>{" "}
          <span className="block md:inline">design.</span>
        </p>
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-6 py-10">
        <div
          data-keep-clear=""
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4"
        >
          <Signature className="inline-block -rotate-4 text-4xl leading-none select-none md:text-5xl" />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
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
