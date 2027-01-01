import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import Block from "../parts/Block";
import Hall from "../parts/Hall";
import Label from "../parts/Label";
import LogLines from "../parts/LogLines";
import Pipe from "../parts/Pipe";
import Service from "../parts/Service";
import Terminal from "../parts/Terminal";
import type { SceneProps } from "./registry";
import { stackrunDemo } from "./stackrunDemo";
import {
  BLOCKS,
  LABELS,
  LIGHTS_ON,
  PIPES,
  RUNNING_FROM,
  SERVICES,
  SERVICE_SIZE,
} from "./stackrunLayout";
import StackrunMachine from "./StackrunMachine";
import { StackSimulation } from "./stackSimulation";

/** Longest step the simulation takes, for example after a hidden tab. */
const MAX_STEP = 0.1;

export default function StackrunScene({ progress }: SceneProps) {
  const [simulation] = useState(
    () => new StackSimulation(stackrunDemo.publish),
  );

  useEffect(() => () => stackrunDemo.reset(), []);

  useFrame((_, delta) => {
    // Paused while the system is being built, and once the visitor moves on.
    if (progress.current < RUNNING_FROM || progress.current > 1.9) return;
    simulation.step(Math.min(delta, MAX_STEP));

    const request = stackrunDemo.asked();
    if (!request) return;
    stackrunDemo.done();
    if (request === "kill") {
      simulation.kill();
    } else {
      simulation.startAgain();
      stackrunDemo.publish({ phase: "idle" });
    }
  });

  return (
    <>
      <Hall progress={progress} range={LIGHTS_ON} />
      <StackrunMachine progress={progress} simulation={simulation} />
      {PIPES.map((pipe, index) => (
        <Pipe key={index} progress={progress} hasPacket={false} {...pipe} />
      ))}
      {BLOCKS.map((block, index) => (
        <Block key={index} progress={progress} {...block} />
      ))}
      {SERVICES.map(({ x, z, range, color }, index) => (
        <Service
          key={x}
          progress={progress}
          range={range}
          position={[x, z]}
          size={SERVICE_SIZE}
          color={color}
          readState={() => simulation.services[index]}
        />
      ))}
      <LogLines progress={progress} simulation={simulation} />
      <Terminal progress={progress} simulation={simulation} />
      {LABELS.map((label) => (
        <Label key={label.text} progress={progress} {...label} />
      ))}
    </>
  );
}
