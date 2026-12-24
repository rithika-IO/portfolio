"use client";

import { useRef } from "react";

/** Where in a stop the whole system is built and running. */
const RUNNING_AT = 0.9;

interface DemoControlsProps {
  label: string;
  /** The simulation is busy, so another press has to wait. */
  isBusy: boolean;
  onPress: () => void;
  /** What just happened, in one or two sentences. */
  status: string;
}

/** The button that breaks a system, and the text that explains its recovery. */
export default function DemoControls({
  label,
  isBusy,
  onPress,
  status,
}: DemoControlsProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleClick = () => {
    if (isBusy) return;
    const stop = buttonRef.current?.closest("[data-map-stop]");
    if (stop) {
      const { top, height } = stop.getBoundingClientRect();
      const target =
        window.scrollY + top + (height - window.innerHeight) * RUNNING_AT;
      // The visitor may press this before the system is built.
      if (window.scrollY < target) window.scrollTo({ top: target });
    }
    onPress();
  };

  return (
    <div className="mt-6 border-t border-dashed border-cream/25 pt-5">
      <button
        ref={buttonRef}
        type="button"
        aria-disabled={isBusy}
        onClick={handleClick}
        className="rounded-lg bg-coral px-4 py-2 font-display text-lg tracking-wide text-ink transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream aria-disabled:bg-cream/20 aria-disabled:text-cream"
      >
        {label}
      </button>
      <p
        aria-live="polite"
        className="mt-3 min-h-[4.5rem] text-sm leading-relaxed text-cream/80"
      >
        {status}
      </p>
    </div>
  );
}
