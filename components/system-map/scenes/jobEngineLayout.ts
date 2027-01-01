import type { CameraKey } from "../cameraPose";
import type { BlockProps } from "../parts/Block";
import type { LabelProps } from "../parts/Label";
import type { PipeProps } from "../parts/Pipe";
import type { Range } from "../timeline";

type Timed<Props> = Omit<Props, "progress">;

const PLATE = 0.16;
const LIFT = 0.02;

/** Negative progress is the journey here from the previous bay. */
export const LIGHTS_ON: Range = [-0.6, -0.1];

/** From here on jobs flow and workers run. */
export const RUNNING_FROM = 0.7;

export const TABLE = { z: 2.2, left: -2.5, right: 6.9, height: PLATE };
export const DONE = { z: -9.4, height: PLATE };
export const API = { x: -4.2, z: 6.4 };

export const WORKERS = [
  { x: -1.6, z: -3.6, range: [0.38, 0.45] },
  { x: 2.2, z: -3.6, range: [0.44, 0.51] },
  { x: 6, z: -3.6, range: [0.5, 0.57] },
] as const;
export const WORKER_SIZE = [2.1, 1.5, 2.1] as const;

const TABLE_X = (TABLE.left + TABLE.right) / 2;
const TABLE_WIDTH = TABLE.right - TABLE.left;

export const BLOCKS: readonly Timed<BlockProps>[] = [
  { range: [0.04, 0.1], position: [API.x, API.z], size: [2, 1.4, 2], color: "cyan" },
  { range: [0.18, 0.24], position: [TABLE_X, TABLE.z], size: [TABLE_WIDTH, PLATE, 2.4], color: "steel" },
  { range: [0.6, 0.66], position: [TABLE_X, DONE.z], size: [TABLE_WIDTH, PLATE, 2], color: "steel" },
];

export const LABELS: readonly Timed<LabelProps>[] = [
  { range: [0.07, 0.1], text: "API", position: [API.x, 8.7] },
  { range: [0.21, 0.24], text: "POSTGRESQL QUEUE", position: [-0.9, 4.35], align: "left" },
  ...WORKERS.map(
    ({ x, z, range }, index): Timed<LabelProps> => ({
      range: [range[1] - 0.03, range[1]],
      text: `WORKER ${index + 1}`,
      position: [x + 0.4, z + 2.35],
      align: "left",
      size: 0.6,
    }),
  ),
  { range: [0.63, 0.66], text: "SUCCEEDED", position: [8.45, DONE.z + 0.1], align: "left", size: 0.65 },
];

export const PIPES: readonly Timed<PipeProps>[] = [
  {
    range: [0.11, 0.18],
    points: [[API.x, LIFT, 5.4], [API.x, LIFT, TABLE.z], [TABLE.left, LIFT, TABLE.z]],
  },
  ...WORKERS.flatMap(({ x, z, range }): Timed<PipeProps>[] => [
    { range: [range[0] - 0.1, range[0]], points: [[x, LIFT, 1], [x, LIFT, z + 1.05]] },
    { range: [0.56, 0.62], points: [[x, LIFT, z - 1.05], [x, LIFT, DONE.z + 1]] },
  ]),
];

const VIEW = { elevation: 0.86, azimuth: -0.3 };

export const CAMERA_KEYS: readonly CameraKey[] = [
  { at: 0, target: [-3.4, 5.2], distance: 18, ...VIEW },
  { at: 0.12, target: [-2.6, 4.8], distance: 17, ...VIEW },
  { at: 0.28, target: [1.6, 2.6], distance: 21, ...VIEW },
  { at: 0.56, target: [2.2, -1], distance: 24, ...VIEW },
  { at: 0.72, target: [1.6, 0.3], distance: 34.5, ...VIEW },
  { at: 1, target: [1.6, 0.3], distance: 34.5, ...VIEW },
];
