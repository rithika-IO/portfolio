import { useEffect, useRef, type RefObject } from "react";

/**
 * Where the visitor is on the map, as one number. Each stop takes two units:
 * for stop i, 2i to 2i + 1 is scrolling through the stop, and 2i + 1 to 2i + 2
 * is travelling to the next one. Kept in a ref so scrolling never re-renders
 * React.
 */
export function useMapPosition(stopsRef: RefObject<HTMLElement | null>) {
  const positionRef = useRef(0);

  useEffect(() => {
    let rafId = 0;

    const updatePosition = () => {
      rafId = 0;
      const stops = Array.from(stopsRef.current?.children ?? []);
      const viewport = window.innerHeight;
      let position = 0;

      for (let i = 0; i < stops.length; i++) {
        const { top, bottom, height } = stops[i].getBoundingClientRect();
        // Not reached yet. The previous stop already set the position.
        if (top > 0) break;
        if (bottom >= viewport) {
          position = i * 2 + -top / Math.max(height - viewport, 1);
          break;
        }
        const isLast = i === stops.length - 1;
        const travelled = Math.min((viewport - bottom) / viewport, 1);
        position = i * 2 + 1 + (isLast ? 0 : travelled);
      }
      positionRef.current = position;
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updatePosition);
    };

    updatePosition();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [stopsRef]);

  return positionRef;
}
