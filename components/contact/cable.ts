/**
 * A hanging cable, simulated as a row of points. Each point remembers where it
 * was, so its speed is the difference between the two (Verlet integration).
 * After every step the points are moved back to the right distance from each
 * other, and that is what makes them behave like one cable.
 */

export interface Point {
  x: number;
  y: number;
}

interface CablePoint extends Point {
  lastX: number;
  lastY: number;
}

const POINTS = 22;
const STEP = 1 / 120;
const GRAVITY = 2400;
/** Share of the speed that is left after one step. */
const DAMPING = 0.988;
const CONSTRAINT_PASSES = 24;
/** Extra length, so a plugged cable hangs a little. */
const SLACK = 1.1;
/** How fast the plug moves to a socket and the cable gets longer for it. */
const PULL = 9;
/** A loose cable is taken back slowly, or it would whip upwards. */
const TAKE_BACK = 1.6;
/** Pixels per step below which the cable counts as still. */
const STILL = 0.02;

export class Cable {
  readonly points: CablePoint[];
  private anchor: Point = { x: 0, y: 0 };
  private freeLength = 0;
  private length = 0;
  private socket: Point | null = null;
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

  /** Hangs the cable straight down from a new place. */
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

  /** Where the end of the cable goes, or null to let it hang. */
  plugInto(socket: Point | null) {
    this.socket = socket;
    this.wake();
  }

  /** A push from the side, strongest at the loose end. */
  push(speed: number) {
    if (this.socket) return;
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

  /** Jumps to where the cable ends up, for visitors who prefer less motion. */
  settle() {
    for (let i = 0; i < 1500 && !this.isStill; i++) this.step();
  }

  private wake() {
    this.stillSteps = 0;
  }

  private step() {
    const { points, socket, anchor } = this;
    const end = points[POINTS - 1];
    const pull = 1 - Math.exp(-PULL * STEP);

    const wanted = socket
      ? Math.hypot(socket.x - anchor.x, socket.y - anchor.y) * SLACK
      : this.freeLength;
    const change = 1 - Math.exp(-(socket ? PULL : TAKE_BACK) * STEP);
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
    if (socket) {
      end.x = end.lastX + (socket.x - end.lastX) * pull;
      end.y = end.lastY + (socket.y - end.lastY) * pull;
    }

    const distance = this.length / (POINTS - 1);
    for (let pass = 0; pass < CONSTRAINT_PASSES; pass++) {
      points[0].x = anchor.x;
      points[0].y = anchor.y;
      // The last piece stands straight up, so the cable enters from above.
      if (socket) {
        points[POINTS - 2].x = end.x;
        points[POINTS - 2].y = end.y - distance * 0.6;
      }
      for (let i = 1; i < POINTS; i++) {
        const a = points[i - 1];
        const b = points[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const current = Math.hypot(dx, dy) || 1;
        // Fixed ends do not give way, so their neighbour moves all the way.
        const aShare = i === 1 ? 0 : socket && i === POINTS - 1 ? 1 : 0.5;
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

/** A smooth SVG path through the middle of every two neighbouring points. */
export function cablePath(points: readonly Point[]) {
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const { x, y } = points[i];
    const next = points[i + 1];
    const isLast = i === points.length - 2;
    const endX = isLast ? next.x : (x + next.x) / 2;
    const endY = isLast ? next.y : (y + next.y) / 2;
    path += ` Q ${x.toFixed(1)} ${y.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
  }
  return path;
}
