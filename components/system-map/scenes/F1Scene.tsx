import { useEffect } from "react";
import ChanceBars from "../parts/ChanceBars";
import FeatureLines from "../parts/FeatureLines";
import Forest from "../parts/Forest";
import Glow from "../parts/Glow";
import Hall from "../parts/Hall";
import Label from "../parts/Label";
import Pipe from "../parts/Pipe";
import Podium from "../parts/Podium";
import ResultField from "../parts/ResultField";
import { RACES } from "./f1Data";
import { f1Demo } from "./f1Demo";
import { FOREST, HISTORY, LABELS, LIGHTS_ON, PIPES } from "./f1Layout";
import F1Machine from "./F1Machine";
import type { SceneProps } from "./registry";

export default function F1Scene({ progress }: SceneProps) {
  const { race: raceIndex } = f1Demo.useEvent();
  const race = RACES[raceIndex];
  useEffect(() => () => f1Demo.reset(), []);

  return (
    <>
      <Hall progress={progress} range={LIGHTS_ON} />
      <F1Machine progress={progress} race={raceIndex} />
      <Glow
        progress={progress}
        range={HISTORY.range}
        position={[HISTORY.x, HISTORY.z]}
        size={14}
        color="red"
      />
      <Glow
        progress={progress}
        range={FOREST.votes}
        position={[FOREST.x, FOREST.z]}
        size={13}
        color="cyan"
        opacity={0.28}
      />
      <ResultField progress={progress} />
      <FeatureLines progress={progress} />
      <Forest progress={progress} votes={race.chances[0].votes} />
      <ChanceBars progress={progress} chances={race.chances} />
      <Podium progress={progress} race={race} />
      {PIPES.map((pipe, index) => (
        <Pipe key={index} progress={progress} {...pipe} />
      ))}
      {LABELS.map((label) => (
        <Label key={label.text} progress={progress} {...label} />
      ))}
    </>
  );
}
