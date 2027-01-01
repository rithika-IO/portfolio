import Block from "../parts/Block";
import Hall from "../parts/Hall";
import Label from "../parts/Label";
import Pipe from "../parts/Pipe";
import { BLOCKS, LABELS, LIGHTS_ON, PIPES } from "./codeGuardianLayout";
import CodeGuardianMachine from "./CodeGuardianMachine";
import type { SceneProps } from "./registry";

export default function CodeGuardianScene({ progress }: SceneProps) {
  return (
    <>
      <Hall progress={progress} range={LIGHTS_ON} />
      <CodeGuardianMachine progress={progress} />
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
