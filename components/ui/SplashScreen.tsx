"use client";

import { useEffect, useRef } from "react";
import { createGate } from "@/components/splash/createGate";
import { useSplashVisibility } from "./useSplashVisibility";

/** Longer than the animation. Only needed if it never reports its end. */
const FAILSAFE_MS = 6000;
const LAYER = "absolute inset-0 size-full";

/**
 * The first visit of a session starts at a gate with the logo as its lock. The
 * page starts behind it while it opens. A click or a key skips it, and visitors
 * who prefer less motion never see it.
 */
export default function SplashScreen() {
  const { shouldShow, reveal, dismiss } = useSplashVisibility();
  const coverRef = useRef<HTMLDivElement>(null);
  const gateRef = useRef<HTMLCanvasElement>(null);
  const keepersRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cover = coverRef.current;
    const gate = gateRef.current;
    const keepers = keepersRef.current;
    if (!shouldShow || !cover || !gate || !keepers) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dismiss();
      return;
    }

    // From here on this screen covers the page itself. See SPLASH_COVER.
    delete document.documentElement.dataset.splash;

    const stop = createGate({ gate, keepers, cover, onUnlock: reveal, onEnd: dismiss });
    if (!stop) {
      dismiss();
      return;
    }
    const failsafe = window.setTimeout(dismiss, FAILSAFE_MS);
    window.addEventListener("keydown", dismiss, { once: true });
    return () => {
      stop();
      window.clearTimeout(failsafe);
      window.removeEventListener("keydown", dismiss);
    };
  }, [shouldShow, reveal, dismiss]);

  if (!shouldShow) return null;

  return (
    <div aria-hidden="true" onClick={dismiss} className="fixed inset-0 z-[9999]">
      <div ref={coverRef} className={`${LAYER} bg-void`} />
      <canvas ref={gateRef} className={LAYER} />
      <canvas ref={keepersRef} className={LAYER} />
    </div>
  );
}
