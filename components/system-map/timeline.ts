/** A slice of the stop's progress, as [start, end]. */
export type Range = readonly [start: number, end: number];

/** How far `progress` is through `range`, clamped to 0..1. */
export function within(progress: number, [start, end]: Range) {
  return Math.min(Math.max((progress - start) / (end - start), 0), 1);
}

export function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

/** Ease out that passes 1 by a few percent before settling on it. */
export function overshoot(t: number) {
  const strength = 1.4;
  const u = t - 1;
  return 1 + (strength + 1) * u * u * u + strength * u * u;
}

/** 1 halfway through, and 0 at both ends. */
export function pulse(t: number) {
  return Math.sin(Math.min(Math.max(t, 0), 1) * Math.PI);
}
