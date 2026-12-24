"use client";

import DemoControls from "./DemoControls";
import { RACES } from "./f1Data";
import { f1Demo } from "./f1Demo";

function describe(race: number) {
  const { name, chances, pick } = RACES[race];
  const result = `${name}: ${chances[0].votes} of 100 trees voted for ${pick}, who started first and won.`;
  return race === RACES.length - 1
    ? `${result} That is four correct picks out of four, but all four winners started first, so harder races are still to come.`
    : result;
}

export default function F1Controls() {
  const { race } = f1Demo.useEvent();

  return (
    <DemoControls
      label="Predict the next race"
      isBusy={false}
      status={describe(race)}
      onPress={() => f1Demo.publish({ race: (race + 1) % RACES.length })}
    />
  );
}
