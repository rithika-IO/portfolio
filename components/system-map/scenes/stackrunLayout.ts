import type { CameraKey } from "../cameraPose";
import type { BlockProps } from "../parts/Block";
import type { Point } from "../parts/path";
import type { LabelProps } from "../parts/Label";
import type { PipeProps } from "../parts/Pipe";
import type { Range } from "../timeline";

type Timed<Props> = Omit<Props, "progress">;

const LIFT = 0.02;

/** Negative progress is the journey here from the previous bay. */
export const LIGHTS_ON: Range = [-0.6, -0.1];

/** From here on the services run. */
export const RUNNING_FROM = 0.7;

const CONFIG = { x: -4.2, z: 5.9 };
const SUPERVISOR = { x: 2.2, z: 3.6, width: 4.6, depth: 1.8 };

/** In the order of SERVICE_NAMES. */
export const SERVICES = [
  { x: -2.2, z: -1.8, color: "cyan", range: [0.36, 0.44] },
  { x: 2.2, z: -1.8, color: "brass", range: [0.42, 0.5] },
  { x: 6.6, z: -1.8, color: "violet", range: [0.48, 0.56] },
] as const;
export const SERVICE_SIZE = [1.9, 2.6, 1.9] as const;

export const TERMINAL = {
  x: 2.2,
  z: -7.7,
  width: 9.4,
  height: 4.6,
  range: [0.62, 0.69] as Range,
};

/** Leans back, so the rows are easy to read from above. */
export const TERMINAL_LEAN = -0.75;

const JOIN_Z = -4;
const HALF = SERVICE_SIZE[2] / 2;

/** From the back of each service, joining into one pipe to the terminal. */
export const OUTPUT_PATHS: readonly (readonly Point[])[] = SERVICES.map(
  ({ x, z }) =>
    x === TERMINAL.x
      ? [[x, LIFT, z - HALF], [x, LIFT, TERMINAL.z + 0.4]]
      : [
          [x, LIFT, z - HALF],
          [x, LIFT, JOIN_Z],
          [TERMINAL.x, LIFT, JOIN_Z],
          [TERMINAL.x, LIFT, TERMINAL.z + 0.4],
        ],
);

export const BLOCKS: readonly Timed<BlockProps>[] = [
  { range: [0.04, 0.1], position: [CONFIG.x, CONFIG.z], size: [1.9, 0.5, 2.3], color: "bone" },
  { range: [0.18, 0.25], position: [SUPERVISOR.x, SUPERVISOR.z], size: [SUPERVISOR.width, 1, SUPERVISOR.depth], color: "ember" },
];

export const LABELS: readonly Timed<LabelProps>[] = [
  { range: [0.07, 0.1], text: "STACKRUN.YAML", position: [CONFIG.x + 0.2, 7.95], size: 0.65 },
  { range: [0.22, 0.25], text: "STACKRUN", position: [SUPERVISOR.x, 5.45] },
  ...["API", "WEB", "WORKER"].map(
    (text, index): Timed<LabelProps> => ({
      range: [SERVICES[index].range[1] - 0.03, SERVICES[index].range[1]],
      text,
      position: [SERVICES[index].x + 0.4, 0.5],
      align: "left",
      size: 0.6,
    }),
  ),
  { range: [0.66, 0.69], text: "ONE OUTPUT", position: [7.9, -7.3], align: "left", size: 0.6 },
];

const SUPERVISOR_BACK = SUPERVISOR.z - SUPERVISOR.depth / 2;

export const PIPES: readonly Timed<PipeProps>[] = [
  {
    range: [0.11, 0.18],
    points: [
      [CONFIG.x, LIFT, CONFIG.z - 1.15],
      [CONFIG.x, LIFT, SUPERVISOR.z],
      [SUPERVISOR.x - SUPERVISOR.width / 2, LIFT, SUPERVISOR.z],
    ],
  },
  ...SERVICES.map(({ x, z, range }, index): Timed<PipeProps> => {
    const start = SUPERVISOR.x + (index - 1) * 1.5;
    const bend = 1.6;
    return {
      range: [range[0] - 0.1, range[0]],
      points:
        x === start
          ? [[x, LIFT, SUPERVISOR_BACK], [x, LIFT, z + HALF]]
          : [
              [start, LIFT, SUPERVISOR_BACK],
              [start, LIFT, bend],
              [x, LIFT, bend],
              [x, LIFT, z + HALF],
            ],
    };
  }),
  ...OUTPUT_PATHS.map(
    (points): Timed<PipeProps> => ({ range: [0.55, 0.63], points }),
  ),
];

const VIEW = { elevation: 0.8, azimuth: -0.3 };

export const CAMERA_KEYS: readonly CameraKey[] = [
  { at: 0, target: [-3.4, 5.6], distance: 18, ...VIEW },
  { at: 0.12, target: [-2.6, 5.2], distance: 17, ...VIEW },
  { at: 0.28, target: [1.4, 3], distance: 20, ...VIEW },
  { at: 0.56, target: [2, -0.5], distance: 25, ...VIEW },
  { at: 0.72, target: [1.7, -0.4], distance: 35.5, ...VIEW },
  { at: 1, target: [1.7, -0.4], distance: 35.5, ...VIEW },
];
