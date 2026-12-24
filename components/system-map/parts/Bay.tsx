import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group } from "three";
import type { SceneId } from "@/content/portfolio";
import { SCENES } from "../scenes/registry";

/** Distance between the middles of two neighbouring bays. */
export const BAY_WIDTH = 24;

interface BayProps {
  id: SceneId;
  index: number;
  /** See useMapPosition. */
  position: RefObject<number>;
}

/** One project's part of the room. Only drawn while the camera can see it. */
export default function Bay({ id, index, position }: BayProps) {
  const groupRef = useRef<Group>(null);
  const progress = useRef(-index * 2);
  const { Scene } = SCENES[id];

  // Runs after the position is updated and before the parts read progress.
  useFrame(() => {
    progress.current = position.current - index * 2;
    if (groupRef.current) {
      groupRef.current.visible =
        progress.current > -1.5 && progress.current < 2.6;
    }
  }, -0.5);

  return (
    <group ref={groupRef} position-x={index * BAY_WIDTH}>
      <Scene progress={progress} />
    </group>
  );
}
