"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { rgb } from "@/lib/dots/pen";
import { PALETTE, type Accent } from "@/lib/theme";
import { Cable, cablePath, type Point } from "./cable";
import { createBeacon } from "./createBeacon";
import { announcePower, onTransmit } from "./transmit";

/** The strands in the cable, in the colours that the line has collected. */
const STRANDS = [
  PALETTE.bone,
  PALETTE.violet,
  PALETTE.brass,
  PALETTE.cyan,
  PALETTE.red,
];
/** Length of one strand before the next one comes to the front, in pixels. */
const STRAND_LENGTH = 9;
/** Pixels per second that the power moves along a plugged cable. */
const FLOW = 70;
/** Length of the loose cable, as a share of the way down to the cards. */
const FREE_LENGTH = 0.62;
/** Height of the plug, from the end of the cable to the card. */
const PLUG_HEIGHT = 34;
/** Time to reach the next card before the cable lets go. */
const UNPLUG_DELAY = 220;
/** How long a question from the panel is on the air. */
const MESSAGE_TIME = 2600;

/**
 * Hangs a cable from the transmitter and plugs it into the card that is hovered
 * or focused. The transmitter then sends in the colour of that card. Cards mark
 * themselves with [data-socket] and their colour, and the transmitter with
 * [data-beacon] and [data-cable-start]. On touch screens nothing can hover, so
 * the cable stays in the first card.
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
    const beaconBox = area?.querySelector<HTMLElement>("[data-beacon]");
    const beaconCanvas = beaconBox?.querySelector("canvas");

    const beacon =
      beaconBox && beaconCanvas ? createBeacon(beaconCanvas, beaconBox) : null;
    // Without a transmitter, the cable goes on where the line ends.
    const port = area?.querySelector(beacon ? "[data-cable-start]" : "[data-line-end]");
    if (!area || !plug || !cables || !port || cards.length === 0) {
      beacon?.dispose();
      return;
    }
    // Hidden until now, because without JavaScript it has no place.
    plug.style.visibility = "visible";

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    const cable = new Cable();
    let active: HTMLElement | null = null;
    let angle = 0;
    let rafId = 0;
    let lastTime = 0;
    let unplugTimer = 0;
    let message: Accent | null = null;
    let messageTimer = 0;
    let lastScroll = window.scrollY;
    let isOnScreen = false;
    let flow = 0;
    let speed = 0;

    const sendIn = (card: HTMLElement | null) => {
      const color = card?.dataset.socket as Accent | undefined;
      // A question that is on the air goes first.
      const sending = message ?? color;
      beacon?.power(sending ? rgb(PALETTE[sending]) : null);
      if (beaconBox) announcePower(beaconBox, sending ?? null);
      plug.style.color = color ? PALETTE[color] : PALETTE.muted;
    };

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

      // Power runs down the cable while it is plugged in.
      speed += ((active ? FLOW : 0) - speed) * (1 - Math.exp(-5 * seconds));
      flow = (flow + speed * seconds) % (STRAND_LENGTH * STRANDS.length);
      cables.setAttribute("stroke-dashoffset", String(-flow));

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
      const isBusy = !cable.isStill || speed > 0.5;
      rafId = isBusy && isOnScreen ? requestAnimationFrame(frame) : 0;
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
      sendIn(card);
      cable.plugInto(card && socketOf(card));
      start();
    };

    const stopListening = onTransmit(area, (color) => {
      message = color;
      sendIn(active);
      window.clearTimeout(messageTimer);
      messageTimer = window.setTimeout(() => {
        message = null;
        sendIn(active);
      }, MESSAGE_TIME);
    });

    const measure = () => {
      const { left, top } = area.getBoundingClientRect();
      const cardTop = cards[0].getBoundingClientRect().top - top;
      const from = port.getBoundingClientRect();
      const anchor = { x: from.left - left, y: from.top - top };
      cable.hang(anchor, (cardTop - anchor.y) * FREE_LENGTH);
      if (!mouse.matches) active = cards[0];
      sendIn(active);
      if (active) cable.plugInto(socketOf(active));
      // No need to watch it fall into place after a resize.
      cable.settle();
      draw(1);
      start();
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
      if (!isOnScreen || active || motion.matches) return;
      // Scrolling shakes the loose cable a little.
      cable.push(Math.max(Math.min(moved * 3, 160), -160));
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
        <g ref={cablesRef} fill="none">
          <path strokeWidth={13} strokeDasharray="none" className="stroke-void" />
          <path strokeWidth={9} strokeDasharray="none" className="stroke-bone/25" />
          {STRANDS.map((color, index) => (
            <path
              key={color}
              stroke={color}
              strokeWidth={5.5}
              strokeDasharray={[
                0,
                index * STRAND_LENGTH,
                STRAND_LENGTH - 2,
                (STRANDS.length - 1 - index) * STRAND_LENGTH + 2,
              ].join(" ")}
            />
          ))}
        </g>
        <g ref={plugRef} className="invisible">
          <path
            d="M-9 28V42M9 28V42"
            strokeWidth={6}
            className="stroke-bone"
          />
          <path
            d="M-7 -8H7L10 4H20V26Q20 34 12 34H-12Q-20 34 -20 26V4H-10Z"
            strokeWidth={4}
            strokeLinejoin="round"
            fill="currentColor"
            className="stroke-void transition-colors duration-200"
          />
        </g>
      </svg>
      {children}
    </div>
  );
}
