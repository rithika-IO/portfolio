"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { rgb } from "@/lib/dots/pen";
import { PALETTE, type Accent } from "@/lib/theme";
import { Chain, chainPath } from "./chain";
import { createBeacon } from "./createBeacon";
import { announcePower, onTransmit } from "./transmit";

/** One link seen from the front and one from the side, in pixels of the chain. */
const LINKS = 19;
/** Distance between two glints that run down the chain, and their speed. */
const GLINTS = 150;
const FLOW = 90;
/** Length of the loose chain, as a share of the way down to the windows. */
const FREE_LENGTH = 0.55;
/** How deep the lamp hangs in a window, and how high the hook above it is, as
 *  shares of the width of the window. */
const DEPTH = 0.13;
const HOOK_ABOVE = 0.017;
/** Time to reach the next window before the lamp leaves. */
const LEAVE_DELAY = 220;
/** The light of the lamp. */
const LIGHT: Accent = "brass";
/** How long the call to the listener is on the air. */
const MESSAGE_TIME = 2600;

/**
 * Hangs a lamp on a chain from the transmitter. It swings into the window that
 * is hovered or focused, and the transmitter sends while it is there. Windows
 * mark themselves with [data-window] and get `data-lit` from here, and the
 * transmitter has [data-beacon] and [data-chain-start]. On touch screens nothing
 * can hover, so the lamp stays in the highest window.
 */
export default function ContactLamp({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const lampRef = useRef<SVGGElement>(null);
  const chainRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    const lamp = lampRef.current;
    const lines = chainRef.current?.children;
    const windows = Array.from(
      area?.querySelectorAll<HTMLElement>("[data-window]") ?? [],
    );
    const beaconBox = area?.querySelector<HTMLElement>("[data-beacon]");
    const beaconCanvas = beaconBox?.querySelector("canvas");

    const beacon =
      beaconBox && beaconCanvas ? createBeacon(beaconCanvas, beaconBox) : null;
    // Without a transmitter, the chain hangs where the line ends.
    const port = area?.querySelector(beacon ? "[data-chain-start]" : "[data-line-end]");
    if (!area || !lamp || !lines || !port || windows.length === 0) {
      beacon?.dispose();
      return;
    }
    // Hidden until now, because without JavaScript it has no place.
    lamp.style.visibility = "visible";

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    const chain = new Chain();
    let active: HTMLElement | null = null;
    let angle = 0;
    let rafId = 0;
    let lastTime = 0;
    let leaveTimer = 0;
    let message: Accent | null = null;
    let messageTimer = 0;
    let lastScroll = window.scrollY;
    let isOnScreen = false;
    let flow = 0;
    let speed = 0;

    const glints = lines[lines.length - 1] as SVGPathElement;

    /** Lights the lamp, its window and the transmitter, or puts them out. */
    const shine = () => {
      // A question that is on the air goes first.
      const sending = message ?? (active ? LIGHT : null);
      beacon?.power(sending && rgb(PALETTE[sending]));
      if (beaconBox) announcePower(beaconBox, sending);
      lamp.toggleAttribute("data-lit", active !== null);
      glints.style.opacity = active ? "1" : "0";
      for (const item of windows) {
        item.toggleAttribute("data-lit", item === active);
      }
    };

    const hangIn = (item: HTMLElement) => {
      const origin = area.getBoundingClientRect();
      const { left, top, width } = item.getBoundingClientRect();
      const place = {
        x: left - origin.left + width / 2,
        y: top - origin.top + width * DEPTH,
      };
      chain.leadTo(place, width * (DEPTH + HOOK_ABOVE));
    };

    const draw = (seconds: number) => {
      const { points } = chain;
      const path = chainPath(points, active !== null);
      for (const line of lines) line.setAttribute("d", path);

      // Light runs down the chain while the lamp is in a window.
      speed += ((active ? FLOW : 0) - speed) * (1 - Math.exp(-5 * seconds));
      flow = (flow + speed * seconds) % GLINTS;
      glints.setAttribute("stroke-dashoffset", String(-flow));

      const end = points[points.length - 1];
      const before = points[points.length - 3];
      // A loose lamp follows the chain. In a window it hangs straight.
      const wanted = active
        ? 0
        : (Math.atan2(before.x - end.x, end.y - before.y) * 180) / Math.PI;
      angle += (wanted - angle) * (1 - Math.exp(-12 * seconds));
      lamp.setAttribute(
        "transform",
        `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)}) rotate(${angle.toFixed(1)})`,
      );
    };

    const frame = (time: number) => {
      const seconds = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      chain.advance(seconds);
      draw(seconds);
      // Stops by itself once nothing moves any more.
      const isBusy = !chain.isStill || speed > 0.5;
      rafId = isBusy && isOnScreen ? requestAnimationFrame(frame) : 0;
    };

    const start = () => {
      if (motion.matches) {
        chain.settle();
        draw(1);
        return;
      }
      if (rafId !== 0) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(frame);
    };

    const moveTo = (item: HTMLElement | null) => {
      window.clearTimeout(leaveTimer);
      if (item === active) return;
      active = item;
      shine();
      if (item) hangIn(item);
      else chain.leadTo(null);
      start();
    };

    const stopListening = onTransmit(area, (color) => {
      message = color;
      shine();
      window.clearTimeout(messageTimer);
      messageTimer = window.setTimeout(() => {
        message = null;
        shine();
      }, MESSAGE_TIME);
    });

    const measure = () => {
      const { left, top } = area.getBoundingClientRect();
      const tops = windows.map((item) => item.getBoundingClientRect().top);
      const highest = Math.min(...tops);
      const from = port.getBoundingClientRect();
      const anchor = { x: from.left - left, y: from.top - top };
      chain.hang(anchor, (highest - top - anchor.y) * FREE_LENGTH);
      if (!mouse.matches) active = windows[tops.indexOf(highest)];
      shine();
      if (active) hangIn(active);
      // No need to watch it fall into place after a resize.
      chain.settle();
      draw(1);
      start();
    };

    const windowOf = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLElement>("[data-window]")
        : null;

    const handleEnter = (event: Event) => {
      const item = windowOf(event.target);
      if (item) moveTo(item);
    };
    const handleLeave = (event: Event) => {
      if (!mouse.matches || !windowOf(event.target)) return;
      window.clearTimeout(leaveTimer);
      leaveTimer = window.setTimeout(() => {
        // The keyboard may still be on a window after the mouse has left.
        const focused = windowOf(document.activeElement);
        moveTo(focused?.matches(":focus-visible") ? focused : null);
      }, LEAVE_DELAY);
    };
    const handleScroll = () => {
      const moved = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (!isOnScreen || active || motion.matches) return;
      // Scrolling shakes the loose chain a little.
      chain.push(Math.max(Math.min(moved * 3, 160), -160));
      start();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(area);
    const screenObserver = new IntersectionObserver((entries) => {
      // Several entries can arrive at once. The last is current.
      isOnScreen = entries[entries.length - 1].isIntersecting;
      if (isOnScreen && active) start();
    });
    screenObserver.observe(area);
    area.addEventListener("pointerover", handleEnter);
    area.addEventListener("pointerout", handleLeave);
    area.addEventListener("focusin", handleEnter);
    area.addEventListener("focusout", handleLeave);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      observer.disconnect();
      screenObserver.disconnect();
      stopListening();
      window.clearTimeout(messageTimer);
      beacon?.dispose();
      area.removeEventListener("pointerover", handleEnter);
      area.removeEventListener("pointerout", handleLeave);
      area.removeEventListener("focusin", handleEnter);
      area.removeEventListener("focusout", handleLeave);
      window.removeEventListener("scroll", handleScroll);
      window.clearTimeout(leaveTimer);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={areaRef} className={`relative ${className}`.trim()}>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible text-brass"
      >
        <defs>
          <radialGradient id="lamp-glow">
            <stop offset="0" stopColor="var(--brass)" stopOpacity="0.75" />
            <stop offset="0.35" stopColor="var(--brass)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--brass)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g ref={chainRef} fill="none" strokeLinecap="round">
          {/* Every second link is seen from the side, and the others are rings. */}
          <path stroke="var(--void)" strokeWidth={13} />
          <path stroke="currentColor" strokeWidth={2.6} />
          <path stroke="currentColor" strokeWidth={9} strokeDasharray={`6 ${LINKS - 6}`} />
          <path stroke="var(--void)" strokeWidth={4.4} strokeDasharray={`6 ${LINKS - 6}`} />
          <path
            stroke="var(--bone)"
            strokeWidth={2.6}
            strokeDasharray={`16 ${GLINTS - 16}`}
            className="opacity-0 transition-opacity duration-500"
          />
        </g>
        <g ref={lampRef} className="group/lamp invisible">
          <circle
            cy={38}
            r={95}
            fill="url(#lamp-glow)"
            className="opacity-25 transition-opacity duration-500 group-data-lit/lamp:opacity-100"
          />
          <g stroke="var(--void)" strokeWidth={1.6} strokeLinejoin="round">
            <path d="M-13 25H13L16 31V46L10 54H-10L-16 46V31Z" fill="var(--void)" />
            <path
              d="M-13 25H13L16 31V46L10 54H-10L-16 46V31Z"
              fill="currentColor"
              className="opacity-20 transition-opacity duration-500 group-data-lit/lamp:opacity-60"
            />
            <path
              d="M0 29C4.500 35 6 39 6 43A6 6 0 0 1 -6 43C-6 39 -4.500 35 0 29Z"
              stroke="none"
              fill="var(--bone)"
              className="opacity-40 transition-opacity duration-500 group-data-lit/lamp:opacity-100"
            />
            <path
              d="M0 5L5 15H8L11 10L13 19L19 26H-19L-13 19L-11 10L-8 15H-5Z"
              fill="currentColor"
            />
            <path d="M-13 53H13L5 61H-5Z" fill="currentColor" />
            <circle cy={65} r={3.6} fill="currentColor" />
          </g>
          {/* The bars meet in pointed arches, like the windows do. */}
          <path
            d="M-15 46V32M-5 53V34Q-5 29 -10 26Q-15 29 -15 34M5 53V34Q5 29 0 26Q-5 29 -5 34M15 46V34Q15 29 10 26Q5 29 5 34"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
          />
          <circle cy={3} r={4.5} fill="none" stroke="currentColor" strokeWidth={2.4} />
        </g>
      </svg>
      {children}
    </div>
  );
}
