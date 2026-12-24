"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Cable, cablePath, type Point } from "./cable";

/** Where the cable leaves the wall, as a share of the width. */
const ANCHOR_X = 0.84;
/** Below this width the words need all the room beside the cable. */
const NARROW = 768;
/** Length of the loose cable, as a share of the way down to the cards. */
const FREE_LENGTH = 0.72;
/** Height of the plug, from the end of the cable to the card. */
const PLUG_HEIGHT = 34;
/** Time to reach the next card before the cable lets go. */
const UNPLUG_DELAY = 220;

/**
 * Hangs a cable over the contact section and plugs it into the card that is
 * hovered or focused. Cards mark themselves with [data-socket]. On touch
 * screens nothing can hover, so the cable stays in the first card. On narrow
 * screens it starts below the element marked with [data-cable-free].
 */
export default function ContactCable({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const plugRef = useRef<SVGGElement>(null);
  const cablesRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    const plug = plugRef.current;
    const cables = cablesRef.current;
    const cards = Array.from(
      area?.querySelectorAll<HTMLElement>("[data-socket]") ?? [],
    );
    if (!area || !plug || !cables || cards.length === 0) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    const cable = new Cable();
    let active: HTMLElement | null = null;
    let angle = 0;
    let rafId = 0;
    let lastTime = 0;
    let unplugTimer = 0;
    let lastScroll = window.scrollY;

    const socketOf = (card: HTMLElement): Point => {
      const origin = area.getBoundingClientRect();
      const { left, top, width } = card.getBoundingClientRect();
      return {
        x: left - origin.left + width / 2,
        y: top - origin.top - PLUG_HEIGHT,
      };
    };

    const draw = (seconds: number) => {
      const { points } = cable;
      const path = cablePath(points);
      for (const line of cables.children) line.setAttribute("d", path);

      const end = points[points.length - 1];
      const before = points[points.length - 3];
      // A loose plug follows the cable. A plugged one stands straight.
      const wanted = active
        ? 0
        : (Math.atan2(before.x - end.x, end.y - before.y) * 180) / Math.PI;
      angle += (wanted - angle) * (1 - Math.exp(-12 * seconds));
      plug.setAttribute(
        "transform",
        `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)}) rotate(${angle.toFixed(1)})`,
      );
    };

    const frame = (time: number) => {
      const seconds = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      cable.advance(seconds);
      draw(seconds);
      // Stops by itself once nothing moves any more.
      rafId = cable.isStill ? 0 : requestAnimationFrame(frame);
    };

    const start = () => {
      if (motion.matches) {
        cable.settle();
        draw(1);
        return;
      }
      if (rafId !== 0) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(frame);
    };

    const plugInto = (card: HTMLElement | null) => {
      window.clearTimeout(unplugTimer);
      if (card === active) return;
      active = card;
      cable.plugInto(card && socketOf(card));
      start();
    };

    const measure = () => {
      const { width, top } = area.getBoundingClientRect();
      const cardTop = cards[0].getBoundingClientRect().top - top;
      const words = area.querySelector("[data-cable-free]");
      const anchor =
        width < NARROW && words
          ? // Comes in from the edge of the screen, below the words.
            { x: width + 40, y: words.getBoundingClientRect().bottom - top }
          : { x: width * ANCHOR_X, y: 0 };
      cable.hang(anchor, (cardTop - anchor.y) * FREE_LENGTH);
      if (!mouse.matches) active = cards[0];
      if (active) cable.plugInto(socketOf(active));
      // No need to watch it fall into place after a resize.
      cable.settle();
      draw(1);
    };

    const cardOf = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLElement>("[data-socket]")
        : null;

    const handleEnter = (event: Event) => {
      const card = cardOf(event.target);
      if (card) plugInto(card);
    };
    const handleLeave = (event: Event) => {
      if (!mouse.matches || !cardOf(event.target)) return;
      window.clearTimeout(unplugTimer);
      unplugTimer = window.setTimeout(() => {
        // The keyboard may still be on a card after the mouse has left.
        const focused = cardOf(document.activeElement);
        plugInto(focused?.matches(":focus-visible") ? focused : null);
      }, UNPLUG_DELAY);
    };
    const handleScroll = () => {
      const moved = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      const { top, bottom } = area.getBoundingClientRect();
      const isOnScreen = top < window.innerHeight && bottom > 0;
      if (!isOnScreen || active || motion.matches) return;
      // Scrolling shakes the loose cable a little.
      cable.push(Math.max(Math.min(moved * 3, 160), -160));
      start();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(area);
    area.addEventListener("pointerover", handleEnter);
    area.addEventListener("pointerout", handleLeave);
    area.addEventListener("focusin", handleEnter);
    area.addEventListener("focusout", handleLeave);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      observer.disconnect();
      area.removeEventListener("pointerover", handleEnter);
      area.removeEventListener("pointerout", handleLeave);
      area.removeEventListener("focusin", handleEnter);
      area.removeEventListener("focusout", handleLeave);
      window.removeEventListener("scroll", handleScroll);
      window.clearTimeout(unplugTimer);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={areaRef} className={`relative ${className}`.trim()}>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
      >
        <g ref={cablesRef} fill="none" strokeLinecap="round">
          <path strokeWidth={15} className="stroke-charcoal" />
          <path strokeWidth={9} className="stroke-coral" />
        </g>
        <g ref={plugRef}>
          <path
            d="M-9 28V42M9 28V42"
            strokeWidth={6}
            className="stroke-cream"
          />
          <path
            d="M-7 -8H7L10 4H20V26Q20 34 12 34H-12Q-20 34 -20 26V4H-10Z"
            strokeWidth={4}
            strokeLinejoin="round"
            className="fill-coral stroke-charcoal"
          />
        </g>
      </svg>
      {children}
    </div>
  );
}
