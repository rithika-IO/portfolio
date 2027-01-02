import Image from "next/image";
import HeroHeadline from "@/components/ui/HeroHeadline";
import Signature from "@/components/ui/Signature";
import { PORTRAIT } from "@/components/opening/portraitDots";
import { HERO } from "@/content/portfolio";

const FADE = "linear-gradient(#000 55%, transparent 98%)";
const INTRO =
  "z-20 font-serif text-base leading-snug live:absolute md:text-[clamp(1rem,1.5vw,1.45rem)] md:leading-[1.4] live:md:-m-9 live:md:w-[calc(24vw+4.5rem)] live:md:max-w-[27rem] live:md:bg-[radial-gradient(closest-side,rgb(5_5_6/0.9)_55%,transparent)] live:md:p-9 live:max-md:inset-x-6 live:max-md:text-[0.94rem] live:max-md:leading-[1.36]";

/**
 * The first screen. In the animated opening its parts are placed on the stage,
 * and the portrait is drawn by createOpening(). Otherwise they simply stack.
 */
export default function Hero() {
  return (
    <section className="relative flex flex-col gap-6 px-6 pt-18 pb-10 text-bone md:pt-20 live:h-full live:p-0">
      <div className="relative z-20 live:px-6 live:pt-16 live:md:px-[2.5vw] live:md:pt-18">
        <HeroHeadline />
        <Signature className="pointer-events-none absolute right-4 -bottom-3 -rotate-8 text-[clamp(3.5rem,8.5vw,9rem)] leading-none select-none md:right-[6vw] md:bottom-0" />
      </div>

      {/* Hides the cathedral behind the portrait, which has dark hair. */}
      <div
        data-shade=""
        aria-hidden="true"
        className="absolute hidden bg-void opacity-0 live:block"
        style={{
          maskImage: `${FADE}, url(${PORTRAIT.src})`,
          maskSize: "100% 100%",
          maskComposite: "intersect",
        }}
      />
      <Image
        data-photo=""
        src={PORTRAIT.src}
        alt="Rithika Mandiv"
        width={PORTRAIT.width}
        height={PORTRAIT.height}
        unoptimized
        preload
        className="mx-auto w-full max-w-md select-none [mask-image:linear-gradient(#000_70%,transparent)] live:absolute live:mx-0 live:max-w-none live:opacity-0"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-15 hidden h-[42%] bg-linear-to-b from-transparent to-void/90 to-45% live:max-md:block"
      />

      <p className={`${INTRO} live:bottom-[calc(3svh+5.4rem)] live:max-[380px]:bottom-[calc(3svh+6.3rem)] live:md:bottom-[max(9svh,7rem)] live:md:left-[max(1.5rem,3.2vw)]`}>
        {HERO.intro[0]}
      </p>
      <p className={`${INTRO} text-bone/85 live:bottom-[3svh] live:md:right-[max(1.5rem,3.2vw)] live:md:bottom-[max(9svh,7rem)]`}>
        {HERO.intro[1]}
      </p>
    </section>
  );
}
