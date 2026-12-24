/**
 * A small model of stackrun's supervisor. It follows the real rules, and the
 * times are the real ones:
 * - a killed service restarts after 1 second, and each crash in a row doubles it
 * - a run of at least 10 seconds counts as healthy and resets the count
 * - after 5 restarts in a row stackrun gives up on that service
 * - the other services never notice
 * No three.js or React here, so the rules can be tested on their own.
 */

export const SERVICE_NAMES = ["api", "web", "worker"] as const;
export const MAX_RESTARTS = 5;
export const LINE_TRAVEL_SECONDS = 1.5;
export const VISIBLE_ROWS = 9;

const BASE_DELAY = 1;
const MAX_DELAY = 30;
const STABLE_AFTER = 10;
/** Seconds between two lines of output, per service. */
const LINE_EVERY = [0.9, 1.25, 1.6];

/** The service the visitor kills. */
const TARGET = 1;

export interface SimService {
  state: "running" | "waiting" | "stopped";
  /** Seconds in the current state. */
  age: number;
  /** Restarts in a row. */
  attempt: number;
  sinceLine: number;
}

/** A line of output on its way to the terminal. */
export interface SimLine {
  id: number;
  service: number;
  age: number;
}

/** A row in the terminal. Service -1 is stackrun itself. */
export interface SimRow {
  id: number;
  service: number;
  /** Length of the text, as a share of the row. */
  length: number;
}

export type StackEvent =
  | { phase: "killed"; attempt: number; delay: number }
  | { phase: "restarted"; attempt: number }
  | { phase: "healthy" }
  | { phase: "gaveUp" };

function backoffDelay(attempt: number) {
  return Math.min(BASE_DELAY * 2 ** (attempt - 1), MAX_DELAY);
}

function startService(): SimService {
  return { state: "running", age: STABLE_AFTER, attempt: 0, sinceLine: 0 };
}

export class StackSimulation {
  services: SimService[] = SERVICE_NAMES.map(startService);
  lines: SimLine[] = [];
  rows: SimRow[] = [];

  private nextId = 1;
  private readonly onEvent: (event: StackEvent) => void;

  constructor(onEvent: (event: StackEvent) => void) {
    this.onEvent = onEvent;
  }

  /** Kills the target service, as `kill` in a terminal would. */
  kill() {
    const service = this.services[TARGET];
    if (service.state !== "running") return;

    const attempt = service.age >= STABLE_AFTER ? 1 : service.attempt + 1;
    service.age = 0;
    // Output that was already sent still arrives.
    if (attempt > MAX_RESTARTS) {
      service.state = "stopped";
      this.report();
      this.onEvent({ phase: "gaveUp" });
      return;
    }
    service.state = "waiting";
    service.attempt = attempt;
    this.report();
    this.onEvent({ phase: "killed", attempt, delay: backoffDelay(attempt) });
  }

  /** Running `stackrun up` again after it gave up. */
  startAgain() {
    this.services[TARGET] = startService();
    this.report();
  }

  step(seconds: number) {
    this.services.forEach((service, index) => {
      const before = service.age;
      service.age += seconds;

      if (
        service.state === "waiting" &&
        service.age >= backoffDelay(service.attempt)
      ) {
        service.state = "running";
        service.age = 0;
        service.sinceLine = 0;
        this.report();
        this.onEvent({ phase: "restarted", attempt: service.attempt });
        return;
      }
      if (service.state !== "running") return;

      if (service.attempt > 0 && before < STABLE_AFTER && service.age >= STABLE_AFTER) {
        service.attempt = 0;
        this.onEvent({ phase: "healthy" });
      }
      service.sinceLine += seconds;
      if (service.sinceLine >= LINE_EVERY[index]) {
        service.sinceLine = 0;
        this.lines.push({ id: this.nextId++, service: index, age: 0 });
      }
    });

    this.lines.forEach((line) => (line.age += seconds));
    const arrived = this.lines.filter((line) => line.age >= LINE_TRAVEL_SECONDS);
    if (arrived.length > 0) {
      this.lines = this.lines.filter((line) => line.age < LINE_TRAVEL_SECONDS);
      arrived.forEach(({ id, service }) => this.addRow(id, service));
    }
  }

  /** stackrun prints what it does between the output of the services. */
  private report() {
    this.addRow(this.nextId++, -1);
  }

  private addRow(id: number, service: number) {
    // Varies the length without randomness, so it never looks like a pattern.
    const length = 0.35 + ((id * 37) % 60) / 100;
    this.rows = [...this.rows, { id, service, length }].slice(-VISIBLE_ROWS);
  }
}
