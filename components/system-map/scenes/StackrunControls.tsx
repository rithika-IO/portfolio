"use client";

import DemoControls from "./DemoControls";
import { stackrunDemo, type StackrunEvent } from "./stackrunDemo";

function describe(event: StackrunEvent) {
  switch (event.phase) {
    case "idle":
      return "Three services run from one config file. See what happens when web dies.";
    case "asked":
      return "Killing web.";
    case "killed":
      return `web was killed. stackrun restarts it in ${event.delay} ${event.delay === 1 ? "second" : "seconds"}, attempt ${event.attempt} of 5. The other two keep running.`;
    case "restarted":
      return event.attempt === 5
        ? "web is running again, but that was the last attempt. Kill it once more and stackrun gives up."
        : "web is running again. Kill it within 10 seconds and the next wait is twice as long.";
    case "healthy":
      return "web has run for 10 seconds, so stackrun trusts it again and the count is back to zero.";
    case "gaveUp":
      return "web crashed too many times in a row, so stackrun gave up on it. api and worker are still running.";
  }
}

export default function StackrunControls() {
  const event = stackrunDemo.useEvent();
  const hasGivenUp = event.phase === "gaveUp";

  return (
    <DemoControls
      label={hasGivenUp ? "Start web again" : "Kill a service"}
      isBusy={event.phase === "asked" || event.phase === "killed"}
      status={describe(event)}
      onPress={() => {
        if (hasGivenUp) {
          stackrunDemo.ask("start");
          return;
        }
        stackrunDemo.publish({ phase: "asked" });
        stackrunDemo.ask("kill");
      }}
    />
  );
}
