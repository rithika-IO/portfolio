import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  viewShift,
  writeCameraPose,
  type CameraKey,
  type CameraPose,
} from "../cameraPose";

interface CameraRigProps {
  progress: RefObject<number>;
  keys: readonly CameraKey[];
}

/** Drives the default camera and the fog from progress alone. */
export default function CameraRig({ progress, keys }: CameraRigProps) {
  const poseRef = useRef<CameraPose>({
    x: 0,
    z: 0,
    distance: 1,
    elevation: 0,
    azimuth: 0,
  });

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
    writeCameraPose(pose, keys, progress.current, width, height);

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
