/**
 * Calls start shortly before an element scrolls into view, and runs the
 * clean-up that start returns. Keeps work for far sections out of page load.
 */
export function whenNear(element: Element, start: () => () => void) {
  let stop: (() => void) | undefined;
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      stop = start();
    },
    { rootMargin: "80% 0px" },
  );
  observer.observe(element);
  return () => {
    observer.disconnect();
    stop?.();
  };
}
