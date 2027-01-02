import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import AnswerBars from "../parts/AnswerBars";
import DigitField from "../parts/DigitField";
import Glow from "../parts/Glow";
import Hall from "../parts/Hall";
import Keepers from "../parts/Keepers";
import Label from "../parts/Label";
import LossSlope from "../parts/LossSlope";
import NeuronGlobe from "../parts/NeuronGlobe";
import Threads from "../parts/Threads";
import { within } from "../timeline";
import { axonDemo } from "./axonDemo";
import AxonMachine from "./AxonMachine";
import {
  BACKWARD,
  DIGIT,
  FORWARD,
  GLOBE,
  LABELS,
  LIGHTS_ON,
} from "./axonLayout";
import type { SceneProps } from "./registry";

/** Seconds the signal needs when the visitor shows the network a new digit. */
const REPLAY_SECONDS = 1.6;

export default function AxonScene({ progress }: SceneProps) {
  const prediction = axonDemo.useEvent();
  const forward = useRef(0);
  const backward = useRef(0);
  const replay = useRef(1);

  useEffect(() => () => axonDemo.reset(), []);
  // A new digit sends the signal through the network once more.
  useEffect(() => {
    replay.current = 0;
  }, [prediction]);

  // Runs after progress is updated and before the parts read the signal.
  useFrame((_, delta) => {
    replay.current = Math.min(replay.current + delta / REPLAY_SECONDS, 1);
    forward.current = Math.min(
      within(progress.current, FORWARD),
      replay.current,
    );
    backward.current = within(progress.current, BACKWARD);
  }, -0.25);

  return (
    <>
      <Hall progress={progress} range={LIGHTS_ON} />
      <Keepers progress={progress} range={LIGHTS_ON} />
      <AxonMachine progress={progress} forward={forward} backward={backward} />
      <Glow
        progress={progress}
        range={DIGIT.range}
        position={[DIGIT.x, DIGIT.z]}
        size={14}
        color="bone"
        opacity={0.12}
      />
      <Glow
        progress={progress}
        range={GLOBE.range}
        position={[GLOBE.x, GLOBE.z]}
        size={11}
        color="cyan"
        opacity={0.3}
      />
      <DigitField progress={progress} image={prediction.image} />
      <Threads
        progress={progress}
        forward={forward}
        backward={backward}
        neurons={prediction.neurons}
      />
      <NeuronGlobe
        progress={progress}
        forward={forward}
        backward={backward}
        neurons={prediction.neurons}
      />
      <AnswerBars
        progress={progress}
        forward={forward}
        chances={prediction.chances}
      />
      <LossSlope progress={progress} />
      {LABELS.map((label) => (
        <Label key={label.text} progress={progress} {...label} />
      ))}
    </>
  );
}
