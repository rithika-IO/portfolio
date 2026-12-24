import type { RefObject } from "react";
import Block from "../parts/Block";
import CameraRig from "../parts/CameraRig";
import Footprint from "../parts/Footprint";
import Label from "../parts/Label";
import Pipe from "../parts/Pipe";
import Racks from "../parts/Racks";
import {
  BLOCKS,
  CAMERA_KEYS,
  LABELS,
  LIGHTS_ON,
  PIPES,
  ROOM,
} from "./codeGuardianLayout";

interface CodeGuardianSceneProps {
  /** Smoothed 0..1 position. Everything here is derived from it. */
  progress: RefObject<number>;
}

export default function CodeGuardianScene({
  progress,
}: CodeGuardianSceneProps) {
  return (
    <>
      <CameraRig progress={progress} keys={CAMERA_KEYS} />
      <Racks progress={progress} room={ROOM} range={LIGHTS_ON} />
      {BLOCKS.map(({ position, size, shape }, index) => (
        <Footprint key={index} position={position} size={size} shape={shape} />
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
