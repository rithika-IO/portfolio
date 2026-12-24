/**
 * A small model of JobEngine's queue. It follows the real rules:
 * - the oldest pending job is claimed first, and only by one worker
 * - claiming counts as an attempt, even if the worker dies afterwards
 * - a crashed worker leaves its job claimed until the claim is stale
 * - recovery then returns the job to pending, keeping its place and its count
 * No three.js or React here, so the rules can be tested on their own.
 */

export const WORKER_COUNT = 3;
export const PENDING_LIMIT = 6;

const MOVE_SECONDS = 0.8;
const WORK_SECONDS = [1.8, 2.5, 2.1];
const ARRIVAL_SECONDS = 0.75;
const DONE_SECONDS = 1.4;
/** 600 seconds in JobEngine's default settings. */
const STALE_SECONDS = 4.5;
const RESTART_SECONDS = 8;

export type JobStatus = "pending" | "claimed" | "succeeded";

export interface SimJob {
  id: number;
  status: JobStatus;
  attempts: number;
  /** Worker that holds the job, or finished it. */
  worker: number;
  /** Seconds since the last status change. */
  age: number;
  /** True once the job has been returned by recovery. */
  isRecovered: boolean;
}

export interface SimWorker {
  job: SimJob | null;
  isDown: boolean;
  /** Seconds since the crash. */
  downFor: number;
}

export type CrashEvent =
  | { phase: "crashed"; worker: number }
  | { phase: "released" }
  | { phase: "reclaimed"; worker: number; attempts: number }
  | { phase: "succeeded" };

export class JobSimulation {
  jobs: SimJob[] = [];
  workers: SimWorker[] = Array.from({ length: WORKER_COUNT }, () => ({
    job: null,
    isDown: false,
    downFor: 0,
  }));

  private nextId = 1;
  private sinceArrival = 0;
  private lostJob: SimJob | null = null;

  private readonly onEvent: (event: CrashEvent) => void;

  constructor(onEvent: (event: CrashEvent) => void) {
    this.onEvent = onEvent;
    for (let i = 0; i < 4; i++) this.addJob();
  }

  /** Oldest first, which is the order they are claimed in. */
  pending() {
    return this.jobs.filter((job) => job.status === "pending");
  }

  /** Crashes a worker that is running a job. False if that must wait. */
  crash() {
    if (this.lostJob) return false;
    const index = this.workers.findIndex(
      ({ job, isDown }) => !isDown && job !== null && job.age > MOVE_SECONDS,
    );
    if (index === -1) return false;

    const worker = this.workers[index];
    worker.isDown = true;
    worker.downFor = 0;
    this.lostJob = worker.job;
    this.onEvent({ phase: "crashed", worker: index });
    return true;
  }

  step(seconds: number) {
    this.jobs.forEach((job) => (job.age += seconds));

    this.sinceArrival += seconds;
    if (
      this.sinceArrival >= ARRIVAL_SECONDS &&
      this.pending().length < PENDING_LIMIT - 1
    ) {
      this.addJob();
      this.sinceArrival = 0;
    }

    this.workers.forEach((worker, index) => {
      if (worker.isDown) this.recover(worker, seconds);
      else if (worker.job) this.finish(worker, index);
      else this.claim(worker, index);
    });

    this.jobs = this.jobs.filter(
      (job) => job.status !== "succeeded" || job.age < MOVE_SECONDS + DONE_SECONDS,
    );
  }

  private addJob() {
    this.jobs.push({
      id: this.nextId++,
      status: "pending",
      attempts: 0,
      worker: -1,
      age: 0,
      isRecovered: false,
    });
  }

  private claim(worker: SimWorker, index: number) {
    // Jobs still on their way into the table cannot be claimed yet.
    const job = this.pending().find(({ age }) => age > MOVE_SECONDS);
    if (!job) return;
    job.status = "claimed";
    job.worker = index;
    job.attempts += 1;
    job.age = 0;
    worker.job = job;
    if (job === this.lostJob) {
      this.onEvent({ phase: "reclaimed", worker: index, attempts: job.attempts });
    }
  }

  private finish(worker: SimWorker, index: number) {
    const { job } = worker;
    if (!job || job.age < MOVE_SECONDS + WORK_SECONDS[index]) return;
    job.status = "succeeded";
    job.age = 0;
    worker.job = null;
    if (job === this.lostJob) {
      this.lostJob = null;
      this.onEvent({ phase: "succeeded" });
    }
  }

  private recover(worker: SimWorker, seconds: number) {
    worker.downFor += seconds;
    if (worker.job && worker.downFor >= STALE_SECONDS) {
      const { job } = worker;
      job.status = "pending";
      job.worker = -1;
      job.age = 0;
      job.isRecovered = true;
      worker.job = null;
      this.onEvent({ phase: "released" });
    }
    if (worker.downFor >= RESTART_SECONDS) worker.isDown = false;
  }
}

export const MOVE_DURATION = MOVE_SECONDS;
