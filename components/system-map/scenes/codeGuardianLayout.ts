import type { CameraKey } from "../cameraPose";
import type { BlockProps } from "../parts/Block";
import type { LabelProps } from "../parts/Label";
import type { RackRoom } from "../parts/Racks";
import type { PipeProps } from "../parts/Pipe";
import type { Range } from "../timeline";

type Timed<Props> = Omit<Props, "progress">;

/** Height of the worker plate, and of the pipes above their surface. */
const PLATE = 0.16;
const LIFT = 0.02;

export const ROOM: RackRoom = { left: -8.4, right: 11.6, front: 9, back: -17.2 };

/** The racks switch on while the camera still looks down the aisle. */
export const LIGHTS_ON: Range = [0, 0.075];

export const BLOCKS: readonly Timed<BlockProps>[] = [
  { range: [0.14, 0.19], position: [-3.2, 5], size: [2.2, 1.8, 2.2], color: "teal" },
  { range: [0.25, 0.3], position: [3.4, 5], size: [2.6, 1.3, 1.6], color: "yellow" },
  // Analysis worker plate with the two analysers on it.
  { range: [0.35, 0.4], position: [2.5, 0], size: [7, PLATE, 4.4], color: "steel" },
  { range: [0.4, 0.47], position: [0.8, -0.5], size: [1.9, 1.5, 1.7], color: "pink", base: PLATE },
  { range: [0.46, 0.53], position: [4.2, -0.5], size: [1.9, 1.5, 1.7], color: "orange", base: PLATE },
  { range: [0.62, 0.69], position: [2.5, -5.6], size: [2.8, 1.6, 2], color: "green" },
  { range: [0.75, 0.81], position: [2.5, -10.5], size: [2.4, 2, 2.4], color: "teal", shape: "cylinder" },
  // Smaller and off the main line: AI only explains existing findings.
  { range: [0.87, 0.91], position: [-2.6, -5.6], size: [1.4, 1, 1.4], color: "coral" },
];

export const LABELS: readonly Timed<LabelProps>[] = [
  { range: [0.16, 0.19], text: "REPOSITORY", position: [-3.2, 6.65] },
  { range: [0.27, 0.3], text: "BULLMQ QUEUE", position: [3.4, 6.35] },
  { range: [0.37, 0.4], text: "ANALYSIS WORKER", position: [-1, 2.7], align: "left", size: 0.65 },
  { range: [0.44, 0.47], text: "ESLINT", position: [0.8, 0.9], base: PLATE },
  { range: [0.5, 0.53], text: "SEMGREP", position: [4.2, 0.9], base: PLATE },
  { range: [0.66, 0.69], text: "NORMALIZED\nFINDINGS", position: [4.8, -5.6], align: "left" },
  { range: [0.78, 0.81], text: "POSTGRESQL", position: [4.2, -10.5], align: "left" },
  { range: [0.89, 0.91], text: "AI EXPLANATION", position: [-2.6, -4.4], size: 0.6 },
];

export const PIPES: readonly Timed<PipeProps>[] = [
  { range: [0.19, 0.26], points: [[-2.1, LIFT, 5], [2.1, LIFT, 5]] },
  { range: [0.3, 0.36], points: [[3.4, LIFT, 4.2], [3.4, LIFT, 2.2]] },
  // Both analysers report into the same findings.
  {
    range: [0.55, 0.63],
    points: [
      [0.8, PLATE + LIFT, -1.35],
      [0.8, PLATE + LIFT, -2.2],
      [0.8, LIFT, -2.2],
      [0.8, LIFT, -3.3],
      [2.5, LIFT, -3.3],
      [2.5, LIFT, -4.6],
    ],
  },
  {
    range: [0.55, 0.63],
    points: [
      [4.2, PLATE + LIFT, -1.35],
      [4.2, PLATE + LIFT, -2.2],
      [4.2, LIFT, -2.2],
      [4.2, LIFT, -3.3],
      [2.5, LIFT, -3.3],
      [2.5, LIFT, -4.6],
    ],
  },
  { range: [0.7, 0.76], points: [[2.5, LIFT, -6.6], [2.5, LIFT, -9.3]] },
  { range: [0.82, 0.88], points: [[1.1, LIFT, -5.6], [-1.9, LIFT, -5.6]], dashed: true },
];

/**
 * Seen from slightly left, so finished blocks drift right, away from the card.
 * Targets and distances keep every block and label clear of the card at 1024,
 * 1440 and 1920px. Check those widths again after changing any of them.
 */
const VIEW = { elevation: 0.86, azimuth: -0.3 };

export const CAMERA_KEYS: readonly CameraKey[] = [
  // Standing at the entrance, looking down the aisle while the lights come on.
  { at: 0, target: [1.6, -4], distance: 21, elevation: 0.13, azimuth: 0 },
  { at: 0.1, target: [1.6, -4], distance: 18, elevation: 0.16, azimuth: 0 },
  { at: 0.19, target: [-3, 5], distance: 15, ...VIEW },
  { at: 0.3, target: [-0.5, 7], distance: 17.5, ...VIEW },
  { at: 0.53, target: [0.75, 3.5], distance: 19.5, ...VIEW },
  { at: 0.69, target: [1.5, -1], distance: 19.5, ...VIEW },
  { at: 0.81, target: [2.75, -5.25], distance: 22, ...VIEW },
  { at: 0.92, target: [1.75, -5.5], distance: 22, ...VIEW },
  { at: 1, target: [2.25, -0.5], distance: 35, ...VIEW },
];
