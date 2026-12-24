import { createDemoStore } from "./demoStore";
import type { StackEvent } from "./stackSimulation";

export type StackrunEvent =
  | StackEvent
  | { phase: "idle" }
  | { phase: "asked" };

export const stackrunDemo = createDemoStore<StackrunEvent, "kill" | "start">({
  phase: "idle",
});
