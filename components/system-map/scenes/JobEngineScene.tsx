import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import Block from "../parts/Block";
import Crates from "../parts/Crates";
import Footprint from "../parts/Footprint";
import Label from "../parts/Label";
import Pipe from "../parts/Pipe";
import Racks from "../parts/Racks";
import Worker from "../parts/Worker";
import {
  clearCrashRequest,
  hasCrashRequest,
  publishDemoEvent,
} from "./jobEngineDemo";
import {
  BLOCKS,
  LABELS,
  LIGHTS_ON,
  PIPES,
  RUNNING_FROM,
  WORKERS,
  WORKER_SIZE,
} from "./jobEngineLayout";
import { JobSimulation } from "./jobSimulation";
import type { SceneProps } from "./registry";

/** Longest step the simulation takes, for example after a hidden tab. */
const MAX_STEP = 0.1;

export default function JobEngineScene({ progress }: SceneProps) {
  const [simulation] = useState(() => new JobSimulation(publishDemoEvent));

  useEffect(
    () => () => {
      clearCrashRequest();
      publishDemoEvent({ phase: "idle" });
    },
    [],
  );

  useFrame((_, delta) => {
    // Paused while the system is being built, and once the visitor moves on.
    if (progress.current < RUNNING_FROM || progress.current > 1.9) return;
    simulation.step(Math.min(delta, MAX_STEP));
    if (hasCrashRequest() && simulation.crash()) clearCrashRequest();
  });

  return (
    <>
      <Racks progress={progress} range={LIGHTS_ON} />
      {BLOCKS.map((block, index) => (
        <Footprint key={index} {...block} />
      ))}
      {WORKERS.map(({ x, z }) => (
        <Footprint key={x} position={[x, z]} size={WORKER_SIZE} />
      ))}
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
