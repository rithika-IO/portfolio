/** Where in a stop the whole system is built and running. */
const RUNNING_AT = 0.9;

/** Scrolls on if the visitor uses a control before its system is built. */
export function showRunning(control: Element) {
  const stop = control.closest("[data-map-stop]");
  if (!stop) return;
  const { top, height } = stop.getBoundingClientRect();
  const target =
    window.scrollY + top + (height - window.innerHeight) * RUNNING_AT;
  if (window.scrollY < target) window.scrollTo({ top: target });
}
