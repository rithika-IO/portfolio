import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import Block from "../parts/Block";
import Crates from "../parts/Crates";
import Hall from "../parts/Hall";
import Label from "../parts/Label";
import Pipe from "../parts/Pipe";
import Worker from "../parts/Worker";
import { jobEngineDemo } from "./jobEngineDemo";
import {
  BLOCKS,
  LABELS,
  LIGHTS_ON,
  PIPES,
  RUNNING_FROM,
  WORKERS,
  WORKER_SIZE,
} from "./jobEngineLayout";
import JobEngineMachine from "./JobEngineMachine";
import { JobSimulation } from "./jobSimulation";
import type { SceneProps } from "./registry";

/** Longest step the simulation takes, for example after a hidden tab. */
const MAX_STEP = 0.1;

export default function JobEngineScene({ progress }: SceneProps) {
  const [simulation] = useState(() => new JobSimulation(jobEngineDemo.publish));

  useEffect(() => () => jobEngineDemo.reset(), []);

  useFrame((_, delta) => {
    // Paused while the system is being built, and once the visitor moves on.
    if (progress.current < RUNNING_FROM || progress.current > 1.9) return;
    simulation.step(Math.min(delta, MAX_STEP));
    if (jobEngineDemo.asked() && simulation.crash()) jobEngineDemo.done();
  });

  return (
    <>
      <Hall progress={progress} range={LIGHTS_ON} />
      <JobEngineMachine progress={progress} simulation={simulation} />
      {PIPES.map((pipe, index) => (
        <Pipe key={index} progress={progress} hasPacket={false} {...pipe} />
      ))}
      {BLOCKS.map((block, index) => (
        <Block key={index} progress={progress} {...block} />
      ))}
      {WORKERS.map(({ x, z, range }, index) => (
        <Worker
          key={x}
          progress={progress}
          range={range}
          position={[x, z]}
          size={WORKER_SIZE}
          readState={() => simulation.workers[index]}
        />
      ))}
      <Crates progress={progress} simulation={simulation} />
      {LABELS.map((label) => (
        <Label key={label.text} progress={progress} {...label} />
      ))}
    </>
  );
}
