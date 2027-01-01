import TechText from "@/components/ui/TechText";
import { PALETTE } from "@/lib/theme";
import { HERO } from "@/content/portfolio";

const TECH_TEXT_PROPS = {
  color: PALETTE.bone,
  accentColor: PALETTE.red,
  fontWeight: 400,
  letterSpacing: 0,
  fontSize: 400,
  align: "left" as const,
  className: "font-display",
};

export default function HeroHeadline() {
  const [firstWord, secondWord] = HERO.headline.split(" ");

  return (
    <>
      <h1 className="sr-only">Rithika Mandiv, Software Engineer</h1>
      {/* The opening measures every visible [data-headline] box. */}
      <div aria-hidden="true" data-headline-group="">
        {/* Desktop & tablet (md and up): single-line headline */}
        <div
          data-headline={HERO.headline}
          className="-ml-6 hidden md:block md:h-[min(17.2vw,38svh)]"
        >
          <TechText text={HERO.headline} {...TECH_TEXT_PROPS} />
        </div>

        {/* Mobile (below md): two stacked lines */}
        <div className="md:hidden">
          <div data-headline={firstWord} className="-ml-6 h-[30vw]">
            <TechText text={firstWord} {...TECH_TEXT_PROPS} />
          </div>
          <div data-headline={secondWord} className="-mt-[7vw] -ml-6 h-[30vw]">
            <TechText text={secondWord} {...TECH_TEXT_PROPS} />
          </div>
        </div>
      </div>
    </>
  );
}
