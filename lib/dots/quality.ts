/** Slower than about 48 frames per second counts as struggling. */
const SLOW_FRAME = 21;
/** Frames to ignore at the start, while the page is still loading. */
const WARM_UP = 40;
/** Frames between two changes, so each one gets time to show its effect. */
const PATIENCE = 50;
const STEP = 0.78;
const LOWEST = 0.45;

/**
 * Watches how long frames take and lowers the quality when a device cannot keep
 * up. Use `level` for the sharpness, and `share` for the part of the dots to
 * draw: sharpness goes first, because missing dots are easier to notice.
 */
export function createQualityGuard(onChange: () => void) {
  let level = 1;
  let average = 16;
  let frames = 0;

  return {
    get level() {
      return level;
    },
    get share() {
      return 0.72 + 0.28 * level;
    },
    /** Call once per frame with the milliseconds since the last one. */
    measure(elapsed: number) {
      // A long gap is a hidden tab, not a slow device.
      if (elapsed > 250) return;
      frames += 1;
      if (frames <= WARM_UP) return;
      average += (elapsed - average) * 0.05;
      if (frames < WARM_UP + PATIENCE || average < SLOW_FRAME) return;
      if (level <= LOWEST) return;
      level = Math.max(level * STEP, LOWEST);
      average = 16;
      frames = WARM_UP;
      onChange();
    },
  };
}
