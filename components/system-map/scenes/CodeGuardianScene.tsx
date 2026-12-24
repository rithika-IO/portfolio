import Block from "../parts/Block";
import Footprint from "../parts/Footprint";
import Label from "../parts/Label";
import Pipe from "../parts/Pipe";
import Racks from "../parts/Racks";
import { BLOCKS, LABELS, LIGHTS_ON, PIPES } from "./codeGuardianLayout";
import type { SceneProps } from "./registry";

export default function CodeGuardianScene({ progress }: SceneProps) {
  return (
    <>
      <Racks progress={progress} range={LIGHTS_ON} />
      {BLOCKS.map((block, index) => (
        <Footprint key={index} {...block} />
      ))}
      {PIPES.map((pipe, index) => (
        <Pipe key={index} progress={progress} {...pipe} />
      ))}
      {BLOCKS.map((block, index) => (
        <Block key={index} progress={progress} {...block} />
      ))}
      {LABELS.map((label) => (
        <Label key={label.text} progress={progress} {...label} />
      ))}
    </>
  );
}
