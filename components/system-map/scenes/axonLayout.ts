import type { CameraKey } from "../cameraPose";
import type { LabelProps } from "../parts/Label";
import type { Range } from "../timeline";

type Timed<Props> = Omit<Props, "progress">;

/** The first bay: the room lights up while the visitor stands at the door. */
export const LIGHTS_ON: Range = [0, 0.075];

/** Front left: the image, one pillar per pixel. */
export const DIGIT = {
  x: -2.5,
  z: 3.4,
  size: 7,
  height: 1.3,
  range: [0.12, 0.24] as Range,
};
/** Front right: the hidden layer, a globe of neurons above the floor. */
export const GLOBE = {
  x: 6.6,
  y: 3.1,
  z: 3.4,
  radius: 2.4,
  range: [0.24, 0.36] as Range,
};
/** Back right: one bar per possible answer. */
export const ANSWER_BARS = {
  x: 6.6,
  z: -6.3,
  spacing: 0.86,
  /** Height of a bar when the network is certain. */
  height: 4,
  range: [0.36, 0.42] as Range,
};
/** Back left: the loss of five epochs, as a slope with a ball on it. */
export const SLOPE = {
  left: -6,
  width: 6.8,
  z: -6.2,
  depth: 1.5,
  /** Floor units per unit of loss. */
  scale: 15,
  range: [0.72, 0.78] as Range,
  roll: [0.78, 0.9] as Range,
};

/** The signal runs from the pixels through the neurons to the answers. */
export const FORWARD: Range = [0.36, 0.54];
/** Then learning runs back along the same threads. */
export const BACKWARD: Range = [0.57, 0.71];

export const LABELS: readonly Timed<LabelProps>[] = [
  { range: [0.2, 0.24], text: "784 PIXELS", position: [DIGIT.x, 7.6], size: 0.65 },
  { range: [0.32, 0.36], text: "128 NEURONS", position: [GLOBE.x, 7.6], size: 0.65 },
  { range: [0.6, 0.64], text: "LEARNING RUNS BACK", position: [2.4, 7.6], size: 0.4 },
  { range: [0.76, 0.79], text: "0.2550", position: [SLOPE.left + 0.7, SLOPE.z + 1.5], size: 0.5 },
  { range: [0.88, 0.91], text: "0.0460", position: [SLOPE.left + SLOPE.width - 0.7, SLOPE.z + 1.5], size: 0.5 },
  { range: [0.76, 0.79], text: "LOSS OVER 5 EPOCHS", position: [SLOPE.left + SLOPE.width / 2, SLOPE.z + 2.4], size: 0.6 },
];

/** High enough to see the answers behind the frame around the globe. */
const VIEW = { elevation: 0.93, azimuth: -0.3 };

export const CAMERA_KEYS: readonly CameraKey[] = [
  // Standing at the entrance, looking down the aisle while the lights come on.
  { at: 0, target: [1.6, -4], distance: 25, elevation: 0.1, azimuth: 0 },
  { at: 0.1, target: [1.6, -4], distance: 21, elevation: 0.13, azimuth: 0 },
  { at: 0.22, target: [-2.2, 3], distance: 18, elevation: 0.95, azimuth: -0.15 },
  { at: 0.38, target: [2.4, 2.4], distance: 24, ...VIEW },
  { at: 0.56, target: [4, 0], distance: 28, ...VIEW },
  { at: 0.8, target: [2.1, -0.2], distance: 35, ...VIEW },
  { at: 1, target: [2.1, -0.2], distance: 35, ...VIEW },
];
