"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { PALETTE } from "@/lib/theme";
import { layoutHeadline, type Headline } from "./letterO";

const FLIGHT_QUERY =
  "(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";

/** Share of the scroll spent flying. The rest holds About still for reading. */
const FLIGHT_END = 0.8;
/** Where links to #about land, as a share of the scroll. */
const ABOUT_AT = 0.9;
/** Higher follows the scrollbar more tightly. */
const DAMPING = 9;

function subscribe(onChange: () => void) {
  const query = window.matchMedia(FLIGHT_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** How far `value` is from `start` to `end`, clamped to 0..1. */
function within(value: number, start: number, end: number) {
  return Math.min(Math.max((value - start) / (end - start), 0), 1);
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

interface HeroFlightProps {
  hero: ReactNode;
  about: ReactNode;
  headline: string;
}

/**
 * On large screens, scrolling away from the hero flies through the "O" of the
 * headline, and About is on the other side. Three layers share one pinned
 * stage: About at the back, a canvas that draws the wall of letters with a hole
 * in it, and the hero on top. Everywhere else the two sections simply follow
 * each other. The markup is the same in both cases, so nothing remounts.
 */
export default function HeroFlight({ hero, about, headline }: HeroFlightProps) {
  const canFly = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(FLIGHT_QUERY).matches,
    () => false,
  );
  const trackRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const heroLayer = heroRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const title = heroLayer?.querySelector<HTMLElement>("[data-headline]");
    // Only the content grows. Its background fills the doorway from the start.
    const aboutContent = aboutRef.current?.querySelector<HTMLElement>(
      "[data-flight-content]",
    );
    if (!canFly || !track || !heroLayer || !aboutContent) return;
    if (!canvas || !context || !title) return;

    let layout: Headline | null = null;
    let offset = { x: 0, y: 0 };
    let size = { width: 0, height: 0, dpr: 1 };
    let progress = 0;
    let rafId = 0;
    let lastTime = 0;

    const readProgress = () => {
      const { top, height } = track.getBoundingClientRect();
      return within(-top, 0, height - window.innerHeight);
    };

    const draw = () => {
      if (!layout) return;
      const { width, height, dpr } = size;
      const t = within(progress, 0, FLIGHT_END);
      const isFlying = t > 0;
      const hasArrived = t >= 1;

      // The hole has to grow until it is wider than the screen.
      const lastScale = (width / layout.hole.width) * 1.15;
      const scale = lastScale ** (t ** 1.4);
      const center = {
        x: offset.x + layout.hole.x,
        y: offset.y + layout.hole.y,
      };
      const drift = smooth(within(t, 0, 0.75));
      const moveX = center.x + (width / 2 - center.x) * drift - center.x * scale;
      const moveY =
        center.y + (height / 2 - center.y) * drift - center.y * scale;

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (!hasArrived) {
        context.fillStyle = PALETTE.void;
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (isFlying && !hasArrived) {
        context.setTransform(
          scale * dpr,
          0,
          0,
          scale * dpr,
          (moveX + offset.x * scale) * dpr,
          (moveY + offset.y * scale) * dpr,
        );
        context.font = layout.font;
        context.fillStyle = PALETTE.bone;
        for (const { char, x } of layout.glyphs) {
          context.fillText(char, x, layout.baseline);
        }
        // Open the hole gradually, so its shade does not jump at the start.
        context.globalCompositeOperation = "destination-out";
        context.globalAlpha = within(t, 0, 0.15);
        context.fill(layout.hole.path);
        context.globalAlpha = 1;
        context.globalCompositeOperation = "source-over";
      }

      // The canvas takes over the headline, because it stays sharp up close.
      title.style.visibility = isFlying ? "hidden" : "";
      const heroOpacity = 1 - within(scale, 1.5, 4);
      heroLayer.style.transform = isFlying
        ? `translate(${moveX}px, ${moveY}px) scale(${scale})`
        : "";
      heroLayer.style.opacity = String(heroOpacity);
      heroLayer.style.visibility = heroOpacity > 0 ? "" : "hidden";

      const arrival = smooth(within(t, 0.3, 1));
      aboutContent.style.transform = `scale(${0.7 + 0.3 * arrival})`;
      aboutContent.style.opacity = String(within(t, 0.3, 0.7));
    };

    const tick = (time: number) => {
      const seconds = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;
      const target = readProgress();
      progress += (target - progress) * (1 - Math.exp(-DAMPING * seconds));
      const isSettled = Math.abs(target - progress) < 0.0004;
      if (isSettled) progress = target;
      draw();
      rafId = isSettled ? 0 : requestAnimationFrame(tick);
    };

    const wake = () => {
      if (rafId !== 0) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const measure = () => {
      heroLayer.style.transform = "";
      const stage = canvas.getBoundingClientRect();
      const box = title.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = { width: stage.width, height: stage.height, dpr };
      offset = { x: box.left - stage.left, y: box.top - stage.top };
      canvas.width = Math.round(stage.width * dpr);
      canvas.height = Math.round(stage.height * dpr);
      layout = layoutHeadline(
        context,
        headline,
        getComputedStyle(title.firstElementChild ?? title).fontFamily,
        title.clientWidth,
        title.clientHeight,
      );
      draw();
    };

    let isActive = true;
    progress = readProgress();
    measure();
    // The first measurement may have used the fallback font.
    document.fonts.ready.then(() => {
      if (isActive) measure();
    });
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    window.addEventListener("scroll", wake, { passive: true });

    return () => {
      isActive = false;
      observer.disconnect();
      window.removeEventListener("scroll", wake);
      if (rafId !== 0) cancelAnimationFrame(rafId);
      title.style.visibility = "";
      heroLayer.removeAttribute("style");
      aboutContent.removeAttribute("style");
    };
  }, [canFly, headline]);

  return (
    <div ref={trackRef} className={canFly ? "relative h-[250svh]" : "relative"}>
      {/* Links to #home must not point at the hero itself. While it is pinned
          it is always at the top of the window, so the page would not move. */}
      <div id="home" aria-hidden="true" className="absolute top-0" />
      {canFly && (
        <div
          id="about"
          aria-hidden="true"
          className="absolute"
          style={{ top: `${ABOUT_AT * 150}svh` }}
        />
      )}
      <div
        className={canFly ? "sticky top-0 h-svh overflow-hidden" : undefined}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={
            canFly
              ? "pointer-events-none absolute inset-0 z-10 h-full w-full"
              : "hidden"
          }
        />
        <div
          ref={heroRef}
          className={
            canFly
              ? "absolute inset-0 z-20 origin-top-left *:h-full *:bg-transparent"
              : undefined
          }
        >
          {hero}
        </div>
        <div
          ref={aboutRef}
          id={canFly ? undefined : "about"}
          className={
            canFly
              ? "absolute inset-0 *:h-full"
              : "scroll-mt-20"
          }
        >
          {about}
        </div>
      </div>
    </div>
  );
}
