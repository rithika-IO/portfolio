import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  createPose,
  mixPoses,
  viewShift,
  writeCameraPose,
  type CameraKey,
} from "../cameraPose";
import { smooth } from "../timeline";

/** Extra distance halfway between two bays, so the camera clears the machines. */
const TRAVEL_LIFT = 8;

export interface CameraStop {
  /** x of the bay the keys belong to. */
  offset: number;
  keys: readonly CameraKey[];
}

interface CameraRigProps {
  /** See useMapPosition. */
  position: RefObject<number>;
  stops: readonly CameraStop[];
}

/** Drives the default camera and the fog from the map position alone. */
export default function CameraRig({ position, stops }: CameraRigProps) {
  const poseRef = useRef(createPose());
  const nextPoseRef = useRef(createPose());

  useFrame(({ camera, scene, size }) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const { width, height } = size;

    const shift = viewShift(width);
    const view = camera.view;
    if (
      !view?.enabled ||
      view.fullWidth !== width ||
      view.fullHeight !== height
    ) {
      camera.setViewOffset(width, height, -shift.x, -shift.y, width, height);
    }

    const pose = poseRef.current;
    const index = Math.min(Math.floor(position.current / 2), stops.length - 1);
    const local = position.current - index * 2;
    const stop = stops[index];
    writeCameraPose(pose, stop.keys, Math.min(local, 1), width, height);
    pose.x += stop.offset;

    const next = stops[index + 1];
    if (local > 1 && next) {
      const nextPose = nextPoseRef.current;
      writeCameraPose(nextPose, next.keys, 0, width, height);
      nextPose.x += next.offset;
      mixPoses(pose, nextPose, smooth(local - 1));
      pose.distance += Math.sin((local - 1) * Math.PI) * TRAVEL_LIFT;
    }

    const sinE = Math.sin(pose.elevation);
    const cosE = Math.cos(pose.elevation);
    const sinA = Math.sin(pose.azimuth);
    const cosA = Math.cos(pose.azimuth);
    camera.position.set(
      pose.x + sinA * cosE * pose.distance,
      sinE * pose.distance,
      pose.z + cosA * cosE * pose.distance,
    );
    // A fixed (0, 1, 0) would be undefined when looking straight down.
    camera.up.set(-sinA * sinE, cosE, -cosA * sinE);
    camera.lookAt(pose.x, 0, pose.z);

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = pose.distance * 1.5;
      scene.fog.far = pose.distance * 2.8;
    }
  });

  return null;
}
