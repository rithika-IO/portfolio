"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { afterSplash } from "@/components/ui/useSplashVisibility";
import { createOpening, type Opening as Engine } from "./createOpening";
import { loadPortraitDots } from "./portraitDots";

/** Keep this the same as the `live` variant in globals.css. */
const OPENING_QUERY =
  "(scripting: enabled) and (min-width: 300px) and (min-height: 480px) and (prefers-reduced-motion: no-preference)";
const CANVAS = "pointer-events-none absolute inset-0 hidden size-full live:block";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(OPENING_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

interface OpeningProps {
  hero: ReactNode;
  about: ReactNode;
}

/**
 * The hero and About share one pinned stage, and scrolling flies from one into
 * the other. createOpening() does the drawing; this component only provides the
 * layers. Visitors who prefer less motion, and browsers without WebGL, get the
 * same content as two normal sections.
 */
export default function Opening({ hero, about }: OpeningProps) {
  const isAllowed = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(OPENING_QUERY).matches,
    // Most visitors get the animation, so the server prepares for that. The
    // menu would otherwise find #about at the top of the page while loading.
    () => true,
  );
  const [hasFailed, setHasFailed] = useState(false);
  const isLive = isAllowed && !hasFailed;

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const atomRef = useRef<HTMLCanvasElement>(null);
  const instrumentRef = useRef<HTMLCanvasElement>(null);
  const wallRef = useRef<HTMLCanvasElement>(null);
  const cathedralRef = useRef<HTMLCanvasElement>(null);
  const lettersRef = useRef<HTMLCanvasElement>(null);
  const portraitRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine>(null);

  useEffect(() => {
    if (!isLive) return;
    const track = trackRef.current;
    const stage = stageRef.current;
    const heroLayer = heroRef.current;
    const aboutLayer = aboutRef.current;
    const atom = atomRef.current;
    const instrument = instrumentRef.current;
    const wall = wallRef.current;
    const cathedral = cathedralRef.current;
    const letters = lettersRef.current;
    const portrait = portraitRef.current;
    if (!track || !stage || !heroLayer || !aboutLayer) return;
    if (!atom || !instrument || !wall || !cathedral || !letters || !portrait) return;

    const abort = new AbortController();
    const fail = () => {
      if (abort.signal.aborted) return;
      document.documentElement.dataset.opening = "still";
      setHasFailed(true);
    };

    Promise.all([loadPortraitDots(abort.signal), document.fonts.ready])
      .then(([dots]) => {
        afterSplash(() => {
          if (abort.signal.aborted) return;
          engineRef.current = createOpening(
            {
              track,
              stage,
              hero: heroLayer,
              about: aboutLayer,
              canvas: { atom, instrument, wall, cathedral, letters, portrait },
            },
            dots,
            fail,
          );
          if (!engineRef.current) fail();
        }, abort.signal);
      })
      .catch(fail);

    return () => {
      abort.abort();
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [isLive]);

  return (
    <div
      ref={trackRef}
      className="relative bg-void live:h-[320svh] live:md:h-[360svh]"
    >
      {/* Links must not point at the pinned layers. Those are always at the top
          of the window, so the page would not move. */}
      <div id="home" aria-hidden="true" className="absolute top-0" />
      {isLive && (
        <div
          id="about"
          aria-hidden="true"
          className="absolute top-[200svh] md:top-[236svh]"
        />
      )}
      <div
        ref={stageRef}
        className="live:sticky live:top-0 live:h-svh live:overflow-hidden"
      >
        <canvas ref={atomRef} aria-hidden="true" className={CANVAS} />
        <canvas ref={instrumentRef} aria-hidden="true" className={CANVAS} />
        <canvas ref={wallRef} aria-hidden="true" className={`${CANVAS} z-20`} />
        <canvas
          ref={cathedralRef}
          aria-hidden="true"
          className={`${CANVAS} z-20`}
        />
        <canvas
          ref={lettersRef}
          aria-hidden="true"
          className={`${CANVAS} z-20`}
        />
        <div
          ref={heroRef}
          className="live:absolute live:inset-0 live:z-20 live:origin-top-left"
        >
          {hero}
          <canvas
            ref={portraitRef}
            aria-hidden="true"
            className={`${CANVAS} z-10`}
          />
          {/* On phones it is invisible and covers the portrait: tap to scatter. */}
          <button
            type="button"
            onClick={() => engineRef.current?.scatter()}
            className="absolute bottom-[2.5svh] left-1/2 z-30 hidden min-h-11 -translate-x-1/2 border border-brass bg-void/85 px-4 text-sm font-medium text-bone transition-colors hover:bg-brass hover:text-void focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan live:block max-md:live:inset-x-0 max-md:live:top-[40svh] max-md:live:bottom-56 max-md:live:translate-x-0 max-md:live:opacity-0"
          >
            Scatter and look again
          </button>
        </div>
        <div
          ref={aboutRef}
          id={isLive ? undefined : "about"}
          className="scroll-mt-20 live:invisible live:absolute live:inset-0 live:z-10"
        >
          {about}
        </div>
      </div>
    </div>
  );
}
