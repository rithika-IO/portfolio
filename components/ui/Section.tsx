import type { ReactNode } from "react";
import type { Accent } from "@/lib/theme";
import Reveal from "@/components/ui/Reveal";

const STICKER_BG: Record<Accent, string> = {
  cyan: "bg-cyan",
  red: "bg-red",
  brass: "bg-brass",
  bone: "bg-bone",
  violet: "bg-violet",
};

interface SectionLabelProps {
  label: string;
  color: Accent;
}

export function SectionLabel({ label, color }: SectionLabelProps) {
  return (
    <h2
      className={`inline-block -rotate-2 rounded-lg px-4 py-1.5 font-display text-3xl tracking-wide text-void uppercase shadow-sm md:px-5 md:py-2 md:text-5xl ${STICKER_BG[color]}`}
    >
      {label}
    </h2>
  );
}

interface SectionProps {
  id: string;
  label: string;
  color: Accent;
  children: ReactNode;
}

export default function Section({ id, label, color, children }: SectionProps) {
  return (
    <section
      id={id}
      className="mx-auto max-w-7xl scroll-mt-20 border-t border-bone/15 px-6 py-16 md:py-24"
    >
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-3">
          <SectionLabel label={label} color={color} />
        </div>

        <div className="md:col-span-9">
          <Reveal>{children}</Reveal>
        </div>
      </div>
    </section>
  );
}

