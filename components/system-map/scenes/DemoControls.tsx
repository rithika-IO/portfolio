"use client";

import { useRef } from "react";
import { showRunning } from "./showRunning";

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
    if (buttonRef.current) showRunning(buttonRef.current);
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
