const OPEN = "open-helper";

/** Opens the helper in the corner, from anywhere on the page. */
export const openHelper = () => window.dispatchEvent(new Event(OPEN));

/** Calls back when something asks the helper to open. Returns how to stop. */
export function onOpenHelper(callback: () => void) {
  window.addEventListener(OPEN, callback);
  return () => window.removeEventListener(OPEN, callback);
}
