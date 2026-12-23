import { useEffect, useRef, type RefObject } from "react";

/**
 * Scroll position of one stop as 0..1: 0 when its top reaches the top of the
 * viewport, 1 when its bottom reaches the bottom. Kept in a ref so scrolling
 * never re-renders React.
 */
export function useMapProgress(
  stopsRef: RefObject<HTMLElement | null>,
  index: number,
) {
  const progressRef = useRef(0);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const stop = stopsRef.current?.children[index];
      if (!stop) return;
      const { top, height } = stop.getBoundingClientRect();
      const distance = height - window.innerHeight;
      progressRef.current =
        distance > 0 ? Math.min(Math.max(-top / distance, 0), 1) : 0;
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [stopsRef, index]);

  return progressRef;
}
