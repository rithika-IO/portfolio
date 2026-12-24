import type { CameraKey } from "../cameraPose";
import type { LabelProps } from "../parts/Label";
import type { PipeProps } from "../parts/Pipe";
import type { Range } from "../timeline";

type Timed<Props> = Omit<Props, "progress">;

const LIFT = 0.02;

/** Negative progress is the journey here from the previous bay. */
export const LIGHTS_ON: Range = [-0.6, -0.1];

/** The four charts run in a loop: front left, front right, back right, back left. */
export const HISTORY = {
  x: -2.6,
  z: 3.6,
  size: 6.8,
  height: 5,
  range: [0.03, 0.27] as Range,
};
export const FOREST = {
  x: 7,
  z: 3.6,
  size: 6,
  range: [0.38, 0.52] as Range,
  /** When the trees vote. */
  votes: [0.52, 0.6] as Range,
};
export const FEATURES = {
  from: HISTORY.x + HISTORY.size / 2 + 0.1,
  to: FOREST.x - FOREST.size / 2 - 0.1,
  z: 3.6,
  range: [0.27, 0.38] as Range,
};
export const CHANCES = {
  x: 7,
  z: -5.8,
  spacing: 1.35,
  /** Height of a bar with all 100 votes. */
  height: 5,
  range: [0.6, 0.68] as Range,
};
export const PODIUM = { x: -1.4, z: -6.4, range: [0.71, 0.78] as Range };

export const LABELS: readonly Timed<LabelProps>[] = [
  { range: [0.08, 0.12], text: "2,583 RESULTS, 2020 TO 2025", position: [HISTORY.x, 7.7], size: 0.6 },
  { range: [0.2, 0.24], text: "72 WINS FROM POLE", position: [-4.7, -1.9], align: "left", size: 0.55 },
  { range: [0.34, 0.37], text: "11 FEATURES", position: [2.45, 7.7], size: 0.5 },
  { range: [0.48, 0.52], text: "100 DECISION TREES", position: [FOREST.x, 7.7], size: 0.6 },
];

export const PIPES: readonly Timed<PipeProps>[] = [
  {
    range: [0.56, 0.61],
    points: [[FOREST.x, LIFT, 0.4], [FOREST.x, LIFT, -3]],
  },
  {
    range: [0.67, 0.72],
    points: [[3.4, LIFT, CHANCES.z], [2, LIFT, CHANCES.z]],
  },
];

const VIEW = { elevation: 0.8, azimuth: -0.3 };

export const CAMERA_KEYS: readonly CameraKey[] = [
  { at: 0, target: [-2.6, 3.4], distance: 19, ...VIEW },
  { at: 0.24, target: [-2.4, 3.2], distance: 20, elevation: 0.7, azimuth: -0.42 },
  { at: 0.42, target: [2, 3], distance: 25, ...VIEW },
  { at: 0.6, target: [4.4, 0.6], distance: 27, ...VIEW },
  { at: 0.8, target: [2.2, -0.2], distance: 34.5, ...VIEW },
  { at: 1, target: [2.2, -0.2], distance: 34.5, ...VIEW },
];
