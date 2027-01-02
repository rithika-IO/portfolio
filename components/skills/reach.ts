import type { Accent } from "@/lib/theme";

const REACH = "reach";

export interface Reach {
  /** The category of the chosen skill, counted from 0. */
  level: number;
  color: Accent;
}

/** Tells the section which category a visitor looks at, or none. */
export function reach(from: Element, detail: Reach | null) {
  from.dispatchEvent(new CustomEvent(REACH, { bubbles: true, detail }));
}

/** Calls back for every category inside of area. Returns how to stop. */
export function onReach(area: Element, callback: (detail: Reach | null) => void) {
  const handle = (event: Event) =>
    callback((event as CustomEvent<Reach | null>).detail);
  area.addEventListener(REACH, handle);
  return () => area.removeEventListener(REACH, handle);
}
