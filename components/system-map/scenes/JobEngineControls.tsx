"use client";

import { useRef } from "react";
import { requestCrash, useDemoEvent, type DemoEvent } from "./jobEngineDemo";

/** Where in the stop the whole system is built and running. */
const RUNNING_AT = 0.9;

function describe(event: DemoEvent) {
  switch (event.phase) {
    case "idle":
      return "See what happens to a job when the worker running it dies.";
    case "waiting":
      return "Waiting for a worker to pick up a job.";
    case "crashed":
      return `Worker ${event.worker + 1} crashed. Its job is still marked as claimed, so nobody else touches it.`;
    case "released":
      return "The claim is too old, so recovery puts the job back in the queue.";
    case "reclaimed":
      return `After 10 minutes (shortened here), recovery freed the job. Worker ${event.worker + 1} is now on attempt ${event.attempts}.`;
    case "succeeded":
      return "The job finished. A crashed worker did not lose it.";
  }
}

export default function JobEngineControls() {
  const event = useDemoEvent();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleClick = () => {
    const stop = buttonRef.current?.closest("[data-map-stop]");
    if (stop) {
      const { top, height } = stop.getBoundingClientRect();
      const target =
        window.scrollY + top + (height - window.innerHeight) * RUNNING_AT;
      // The visitor may press this before the system is built.
      if (window.scrollY < target) window.scrollTo({ top: target });
    }
    requestCrash();
  };

  const isBusy =
    event.phase === "waiting" ||
    event.phase === "crashed" ||
    event.phase === "released" ||
    event.phase === "reclaimed";

  return (
    <div className="mt-6 border-t border-dashed border-cream/25 pt-5">
      <button
        ref={buttonRef}
        type="button"
        aria-disabled={isBusy}
        onClick={isBusy ? undefined : handleClick}
        className="rounded-lg bg-coral px-4 py-2 font-display text-lg tracking-wide text-ink transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream aria-disabled:bg-cream/20 aria-disabled:text-cream"
      >
        Crash a worker
      </button>
      <p
        aria-live="polite"
        className="mt-3 min-h-[4.5rem] text-sm leading-relaxed text-cream/80"
      >
        {describe(event)}
      </p>
    </div>
  );
}
