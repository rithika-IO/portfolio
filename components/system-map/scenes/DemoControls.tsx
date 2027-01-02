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
    <div className="mt-5 low:mt-3">
      <button
        ref={buttonRef}
        type="button"
        aria-disabled={isBusy}
        onClick={handleClick}
        className="rounded-xs bg-red px-4 py-2 font-display text-lg tracking-wide text-void transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone aria-disabled:bg-bone/20 aria-disabled:text-bone"
      >
        {label}
      </button>
      <p
        aria-live="polite"
        className="mt-2.5 min-h-[4.25rem] text-sm leading-relaxed text-bone/80"
      >
        {status}
      </p>
    </div>
  );
}
