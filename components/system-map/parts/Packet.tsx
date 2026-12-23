import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group } from "three";
import { useKit } from "./kit";
import { pathLength, pointAt, type Point } from "./path";

const SIZE = 0.34;
/** Floor units per second. */
const SPEED = 1.5;
/** Distance over which a packet grows at the start and shrinks at the end. */
const FADE = 0.35;

interface PacketProps {
  progress: RefObject<number>;
  /** Progress from which the packet travels. */
  startsAt: number;
  points: readonly Point[];
}

export default function Packet({ progress, startsAt, points }: PacketProps) {
  const groupRef = useRef<Group>(null);
  const { geometry, material } = useKit();
  const length = pathLength(points);

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) return;
    group.visible = progress.current >= startsAt;
    if (!group.visible) return;

    const distance = (clock.elapsedTime * SPEED) % length;
    const edge = Math.min(distance, length - distance) / FADE;
    pointAt(points, distance, group.position);
    group.scale.setScalar(SIZE * Math.min(Math.max(edge, 0.01), 1));
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh geometry={geometry.box} material={material.coral} />
      <lineSegments geometry={geometry.boxEdges} material={material.outline} />
    </group>
  );
}
