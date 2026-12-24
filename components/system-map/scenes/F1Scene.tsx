import { useEffect } from "react";
import ChanceBars from "../parts/ChanceBars";
import FeatureLines from "../parts/FeatureLines";
import Forest from "../parts/Forest";
import Glow from "../parts/Glow";
import Label from "../parts/Label";
import Pipe from "../parts/Pipe";
import Podium from "../parts/Podium";
import Racks from "../parts/Racks";
import ResultField from "../parts/ResultField";
import { RACES } from "./f1Data";
import { f1Demo } from "./f1Demo";
import { FOREST, HISTORY, LABELS, LIGHTS_ON, PIPES } from "./f1Layout";
import type { SceneProps } from "./registry";

export default function F1Scene({ progress }: SceneProps) {
  const race = RACES[f1Demo.useEvent().race];
  useEffect(() => () => f1Demo.reset(), []);

  return (
    <>
      <Racks progress={progress} range={LIGHTS_ON} />
      <Glow
        progress={progress}
        range={HISTORY.range}
        position={[HISTORY.x, HISTORY.z]}
        size={14}
        color="coral"
      />
      <Glow
        progress={progress}
        range={FOREST.votes}
        position={[FOREST.x, FOREST.z]}
        size={13}
        color="green"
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
