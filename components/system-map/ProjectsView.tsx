"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { SceneId } from "@/content/portfolio";
import { LORE } from "@/content/lore";
import LoreLine from "@/components/ui/LoreLine";
import { SectionTitle } from "@/components/ui/Section";
import SystemMap from "./SystemMap";
import { is3DAllowed, use3DAllowed } from "./use3DAllowed";

interface ProjectsViewProps {
  plain: ReactNode;
  /** Scene ids and cards, one per stop, in the same order. */
  scenes: readonly SceneId[];
  cards: readonly ReactNode[];
  rest: ReactNode;
}

export default function ProjectsView({
  plain,
  scenes,
  cards,
  rest,
}: ProjectsViewProps) {
  const allowed = use3DAllowed();
  const [failed, setFailed] = useState(false);
  const handleFailure = useCallback(() => setFailed(true), []);
  const loadHandled = useRef(false);

  /*
   * The map is taller than the plain section, so a hash target below it moves
   * when the layout switches after hydration. Scroll to it again, once.
   */
  useEffect(() => {
    if (loadHandled.current) return;
    // The switch is still to come: wait for the render that contains the map.
    if (!allowed && is3DAllowed()) return;
    loadHandled.current = true;
    if (!allowed || !window.location.hash) return;

    const id = decodeURIComponent(window.location.hash.slice(1));
    // Fonts change the height of the sections above, so wait for them.
    document.fonts.ready.then(() => {
      const scrollToTarget = () =>
        document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
      scrollToTarget();
      // The browser's own smooth scroll to the hash may still be running and
      // push the page a few pixels further. Correct that on the next frame.
      requestAnimationFrame(scrollToTarget);
    });
  }, [allowed]);

  if (!allowed || failed) return plain;

  return (
    <section id="projects" className="scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 pt-24 pb-12 md:pb-16">
        <LoreLine className="mb-5">{LORE.projects}</LoreLine>
            <SectionTitle>Projects</SectionTitle>
      </div>

      <SystemMap scenes={scenes} cards={cards} onFailure={handleFailure} />

      <div className="mx-auto max-w-7xl px-6 py-24">
        <div className="grid grid-cols-12 gap-12">
          <div className="col-span-9 col-start-4">{rest}</div>
        </div>
      </div>
    </section>
  );
}
