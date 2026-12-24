"use client";

import DemoControls from "./DemoControls";
import { jobEngineDemo, type JobEngineEvent } from "./jobEngineDemo";

function describe(event: JobEngineEvent) {
  switch (event.phase) {
    case "idle":
      return "See what happens to a job when the worker running it dies.";
    case "waiting":
      return "Waiting for a worker to pick up a job.";
    case "crashed":
      return `Worker ${event.worker + 1} crashed. Its job is still marked as claimed, so nobody else touches it.`;
    case "released":
      return "The claim is too old, so recovery puts the job back in the queue.";
    case "reclaimed":
      return `After 10 minutes (shortened here), recovery freed the job. Worker ${event.worker + 1} is now on attempt ${event.attempts}.`;
    case "succeeded":
      return "The job finished. A crashed worker did not lose it.";
  }
}

export default function JobEngineControls() {
  const event = jobEngineDemo.useEvent();

  return (
    <DemoControls
      label="Crash a worker"
      isBusy={event.phase !== "idle" && event.phase !== "succeeded"}
      status={describe(event)}
      onPress={() => {
        jobEngineDemo.publish({ phase: "waiting" });
        jobEngineDemo.ask("crash");
      }}
    />
  );
}
