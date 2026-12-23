import { smooth, within } from "./timeline";
import { CARD_RIGHT, GRID_PX, NAVBAR_PX } from "./layout";

export const FOV = 35;
const HALF_FOV_TAN = Math.tan((FOV * Math.PI) / 360);

/** Shape of the free space the keyframe distances are tuned for (1440x900). */
const TUNED_ASPECT = 0.976;

export interface CameraKey {
  at: number;
  /** Point on the floor the camera looks at, as [x, z]. */
  target: readonly [x: number, z: number];
  distance: number;
  /** Radians above the floor. Half a turn over 2 looks straight down. */
  elevation: number;
  /** Radians around the vertical axis. 0 looks along -z. */
  azimuth: number;
}

export interface CameraPose {
  x: number;
  z: number;
  distance: number;
  elevation: number;
  azimuth: number;
}

/** Pixels that move the scene into the middle of the space right of the card. */
export function viewShift(width: number) {
  return { x: (width * CARD_RIGHT) / 2, y: NAVBAR_PX / 2 };
}

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/**
 * Straight down on the paper, with one grid cell per CSS grid cell and the
 * lines in the same place, so the canvas replaces the CSS grid unnoticed.
 */
function paperPose(near: CameraKey, width: number, height: number): CameraPose {
  const shift = viewShift(width);
  const x = (width / 2 + shift.x) / GRID_PX;
  const z = (height / 2 + shift.y) / GRID_PX;
  return {
    x: x + Math.round(near.target[0] - x),
    z: z + Math.round(near.target[1] - z),
    distance: height / GRID_PX / (2 * HALF_FOV_TAN),
    elevation: Math.PI / 2,
    azimuth: 0,
  };
}

/** Writes the pose for `progress` into `out`. The first key ends the tilt. */
export function writeCameraPose(
  out: CameraPose,
  keys: readonly CameraKey[],
  progress: number,
  width: number,
  height: number,
) {
  const freeAspect = (width * (1 - CARD_RIGHT)) / height;
  const pullBack = Math.max(1, TUNED_ASPECT / freeAspect);

  let next = keys.findIndex((key) => progress < key.at);
  if (next === -1) next = keys.length - 1;
  const to = keys[next];

  if (next === 0) {
    const paper = paperPose(to, width, height);
    const t = smooth(within(progress, [0, to.at]));
    out.x = mix(paper.x, to.target[0], t);
    out.z = mix(paper.z, to.target[1], t);
    out.distance = mix(paper.distance, to.distance * pullBack, t);
    out.elevation = mix(paper.elevation, to.elevation, t);
    out.azimuth = mix(paper.azimuth, to.azimuth, t);
    return;
  }

  const from = keys[next - 1];
  const t = smooth(within(progress, [from.at, to.at]));
  out.x = mix(from.target[0], to.target[0], t);
  out.z = mix(from.target[1], to.target[1], t);
  out.distance = mix(from.distance, to.distance, t) * pullBack;
  out.elevation = mix(from.elevation, to.elevation, t);
  out.azimuth = mix(from.azimuth, to.azimuth, t);
}
