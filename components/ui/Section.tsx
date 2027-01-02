import type { ReactNode } from "react";
import LoreLine from "@/components/ui/LoreLine";
import Reveal from "@/components/ui/Reveal";

const TITLE_SIZE = {
  large: "text-[clamp(4.5rem,13vw,11rem)]",
  small: "text-[clamp(3.25rem,8vw,7rem)]",
};

/** The large title of a section. */
export function SectionTitle({
  size = "large",
  children,
}: {
  size?: keyof typeof TITLE_SIZE;
  children: ReactNode;
}) {
  return (
    <h2
      className={`font-display leading-[0.82] text-balance text-bone uppercase ${TITLE_SIZE[size]}`}
    >
      {children}
    </h2>
  );
}

interface SectionProps {
  id: string;
  label: string;
  /** A line of the story above the title. */
  lore?: string;
  children: ReactNode;
}

export default function Section({ id, label, lore, children }: SectionProps) {
  return (
    <section
      id={id}
      className="mx-auto max-w-7xl scroll-mt-20 px-6 py-16 md:py-24"
    >
      <div className="mb-12 md:mb-16">
        {lore && <LoreLine className="mb-5">{lore}</LoreLine>}
        <SectionTitle>{label}</SectionTitle>
      </div>
      <Reveal>{children}</Reveal>
    </section>
  );
}

