"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import Logo from "./Logo";
import { useSplashVisibility } from "./useSplashVisibility";

/** Longer than the animation. Only needed if it never reports its end. */
const FAILSAFE_MS = 4000;

/**
 * The first visit of a session starts with the logo: the gear draws itself and
 * turns, and one line writes the letters. The screen stays dark at the end,
 * because the opening starts in the dark as well. A click or a key skips it,
 * and visitors who prefer less motion never see it.
 */
export default function SplashScreen() {
  const { shouldShow, dismiss } = useSplashVisibility();
  const screenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const screen = screenRef.current;
    if (!shouldShow || !screen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dismiss();
      return;
    }

    // From here on this screen covers the page itself. See SPLASH_COVER.
    delete document.documentElement.dataset.splash;

    const find = gsap.utils.selector(screen);
    const gear = find("[data-gear]");
    const rim = find("[data-rim]");
    const letters = find("[data-letters]");
    const light = find("[data-light]")[0];
    /** Turns the light back, so it stays red on the left while the gear turns. */
    const holdLight = () =>
      light?.setAttribute(
        "gradientTransform",
        `rotate(${-Number(gsap.getProperty(gear[0], "rotation"))} 50 50)`,
      );
    const timeline = gsap
      .timeline({ onComplete: dismiss })
      .set(screen.firstElementChild, { opacity: 1 })
      .set(gear, { opacity: 0 })
      .set(rim, { opacity: 1, strokeDasharray: 1, strokeDashoffset: 1 })
      .set(letters, { strokeDasharray: 1, strokeDashoffset: 1 })
      .to(rim, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" }, 0.1)
      .to(gear, { opacity: 1, duration: 0.35 }, 0.7)
      .to([gear, rim], { rotation: 60, svgOrigin: "50 50", duration: 1.6, ease: "power2.inOut", onUpdate: holdLight }, 0.5)
      .to(letters, { strokeDashoffset: 0, duration: 0.85, ease: "power2.inOut" }, 0.65)
      .to(screen.firstElementChild, { opacity: 0, scale: 1.25, duration: 0.45, ease: "power2.in" }, 1.95);

    const failsafe = window.setTimeout(dismiss, FAILSAFE_MS);
    window.addEventListener("keydown", dismiss, { once: true });
    return () => {
      timeline.kill();
      window.clearTimeout(failsafe);
      window.removeEventListener("keydown", dismiss);
    };
  }, [shouldShow, dismiss]);

  if (!shouldShow) return null;

  return (
    <div
      ref={screenRef}
      aria-hidden="true"
      onClick={dismiss}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-void"
    >
      <div className="size-44 opacity-0 md:size-56">
        <Logo className="size-full overflow-visible" />
      </div>
    </div>
  );
}
