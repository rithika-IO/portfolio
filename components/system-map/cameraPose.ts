import { smooth, within } from "./timeline";
import { CARD_RIGHT, NAVBAR_PX } from "./layout";

export const FOV = 35;

/** Shape of the free space the keyframe distances are tuned for (1440x900). */
const TUNED_ASPECT = 0.976;
const TUNED_FREE_HEIGHT = 1 - NAVBAR_PX / 900;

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

export function createPose(): CameraPose {
  return { x: 0, z: 0, distance: 1, elevation: 0, azimuth: 0 };
}

/** Pixels that move the scene into the middle of the space right of the card. */
export function viewShift(width: number) {
  return { x: (width * CARD_RIGHT) / 2, y: NAVBAR_PX / 2 };
}

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/** Moves `out` towards `to` by `t`. */
export function mixPoses(out: CameraPose, to: CameraPose, t: number) {
  out.x = mix(out.x, to.x, t);
  out.z = mix(out.z, to.z, t);
  out.distance = mix(out.distance, to.distance, t);
  out.elevation = mix(out.elevation, to.elevation, t);
  out.azimuth = mix(out.azimuth, to.azimuth, t);
}

/** Writes the pose for `progress` into `out`. */
export function writeCameraPose(
  out: CameraPose,
  keys: readonly CameraKey[],
  progress: number,
  width: number,
  height: number,
) {
  const freeAspect = (width * (1 - CARD_RIGHT)) / height;
  // Narrow windows lose space to the card, short ones to the navbar.
  const freeHeight = 1 - NAVBAR_PX / height;
  const pullBack = Math.max(
    1,
    TUNED_ASPECT / freeAspect,
    TUNED_FREE_HEIGHT / freeHeight,
  );

  const last = keys.length - 1;
  const found = keys.findIndex((key) => progress < key.at);
  const next = found === -1 ? last : Math.max(found, 1);
  const from = keys[next - 1];
  const to = keys[next];
  const t = smooth(within(progress, [from.at, to.at]));
  out.x = mix(from.target[0], to.target[0], t);
  out.z = mix(from.target[1], to.target[1], t);
  out.distance = mix(from.distance, to.distance, t) * pullBack;
  out.elevation = mix(from.elevation, to.elevation, t);
  out.azimuth = mix(from.azimuth, to.azimuth, t);
}
