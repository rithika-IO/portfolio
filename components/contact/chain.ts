/**
 * A hanging chain, simulated as a row of points. Each point remembers where it
 * was, so its speed is the difference between the two (Verlet integration).
 * After every step the points are moved back to the right distance from each
 * other, and that is what makes them behave like one chain.
 */

export interface Point {
  x: number;
  y: number;
}

interface ChainPoint extends Point {
  lastX: number;
  lastY: number;
}

const POINTS = 22;
const STEP = 1 / 120;
const GRAVITY = 2400;
/** Share of the speed that is left after one step. */
const DAMPING = 0.988;
const CONSTRAINT_PASSES = 24;
/** Extra length, so a chain with a place to be hangs a little. */
const SLACK = 1.025;
/** How fast the end moves to its place and the chain gets longer for it. */
const PULL = 9;
/** A loose chain is taken back slowly, or it would whip upwards. */
const TAKE_BACK = 1.6;
/** Pixels per step below which the chain counts as still. */
const STILL = 0.02;

export class Chain {
  readonly points: ChainPoint[];
  private anchor: Point = { x: 0, y: 0 };
  private freeLength = 0;
  private length = 0;
  private place: Point | null = null;
  private drop = 0;
  private rest = 0;
  private stillSteps = 0;

  constructor() {
    this.points = Array.from({ length: POINTS }, () => ({
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
    }));
  }

  /** Hangs the chain straight down from a new place. */
  hang(anchor: Point, freeLength: number) {
    this.anchor = anchor;
    this.freeLength = freeLength;
    this.length = freeLength;
    this.points.forEach((point, index) => {
      point.x = point.lastX = anchor.x;
      point.y = point.lastY = anchor.y + (freeLength * index) / (POINTS - 1);
    });
    this.wake();
  }

  /**
   * Where the end of the chain goes, or null to let it hang. The chain runs over
   * a hook there, and the end hangs `drop` pixels below it.
   */
  leadTo(place: Point | null, drop = 0) {
    this.place = place;
    this.drop = drop;
    this.wake();
  }

  /** A push from the side, strongest at the loose end. */
  push(speed: number) {
    if (this.place) return;
    this.points.forEach((point, index) => {
      point.lastX -= speed * STEP * (index / (POINTS - 1));
    });
    this.wake();
  }

  get isStill() {
    return this.stillSteps > 30;
  }

  /** Moves time forward. Call it once per frame. */
  advance(seconds: number) {
    this.rest += Math.min(seconds, 0.05);
    while (this.rest >= STEP) {
      this.rest -= STEP;
      this.step();
    }
  }

  /** Jumps to where the chain ends up, for visitors who prefer less motion. */
  settle() {
    for (let i = 0; i < 1500 && !this.isStill; i++) this.step();
  }

  private wake() {
    this.stillSteps = 0;
  }

  private step() {
    const { points, place, anchor, drop } = this;
    const end = points[POINTS - 1];
    const pull = 1 - Math.exp(-PULL * STEP);

    const wanted = place
      ? Math.hypot(place.x - anchor.x, place.y - drop - anchor.y) * SLACK
      : this.freeLength;
    const change = 1 - Math.exp(-(place ? PULL : TAKE_BACK) * STEP);
    this.length += (wanted - this.length) * change;

    let movement = Math.abs(wanted - this.length) * change;
    for (const point of points) {
      const speedX = (point.x - point.lastX) * DAMPING;
      const speedY = (point.y - point.lastY) * DAMPING;
      point.lastX = point.x;
      point.lastY = point.y;
      point.x += speedX;
      point.y += speedY + GRAVITY * STEP * STEP;
    }
    if (place) {
      end.x = end.lastX + (place.x - end.lastX) * pull;
      end.y = end.lastY + (place.y - end.lastY) * pull;
    }

    // The last piece stays straight below the hook, so it is not stretched.
    const pieces = place ? POINTS - 2 : POINTS - 1;
    const distance = this.length / pieces;
    for (let pass = 0; pass < CONSTRAINT_PASSES; pass++) {
      points[0].x = anchor.x;
      points[0].y = anchor.y;
      if (place) {
        points[POINTS - 2].x = end.x;
        points[POINTS - 2].y = end.y - drop;
      }
      for (let i = 1; i <= pieces; i++) {
        const a = points[i - 1];
        const b = points[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const current = Math.hypot(dx, dy) || 1;
        // Fixed ends do not give way, so their neighbour moves all the way.
        const aShare = i === 1 ? 0 : place && i === pieces ? 1 : 0.5;
        const correction = (current - distance) / current;
        a.x += dx * correction * aShare;
        a.y += dy * correction * aShare;
        b.x -= dx * correction * (1 - aShare);
        b.y -= dy * correction * (1 - aShare);
      }
    }

    for (const point of points) {
      movement = Math.max(
        movement,
        Math.abs(point.x - point.lastX),
        Math.abs(point.y - point.lastY),
      );
    }
    this.stillSteps = movement < STILL ? this.stillSteps + 1 : 0;
  }
}

/**
 * A smooth SVG path through the middle of every two neighbouring points. With a
 * hook, it goes to the last but one and then straight down.
 */
export function chainPath(all: readonly Point[], hasHook: boolean) {
  const points = hasHook ? all.slice(0, -1) : all;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const { x, y } = points[i];
    const next = points[i + 1];
    const isLast = i === points.length - 2;
    const endX = isLast ? next.x : (x + next.x) / 2;
    const endY = isLast ? next.y : (y + next.y) / 2;
    path += ` Q ${x.toFixed(1)} ${y.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
  }
  if (!hasHook) return path;
  const end = all[all.length - 1];
  return `${path} L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}
