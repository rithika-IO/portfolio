import { createDemoStore } from "./demoStore";
import type { CrashEvent } from "./jobSimulation";

export type JobEngineEvent =
  | CrashEvent
  | { phase: "idle" }
  | { phase: "waiting" };

export const jobEngineDemo = createDemoStore<JobEngineEvent, "crash">({
  phase: "idle",
});
