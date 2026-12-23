import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group } from "three";
import { overshoot, within, type Range } from "../timeline";
import { useKit, type BlockColor } from "./kit";

export interface BlockProps {
  progress: RefObject<number>;
  /** When the block rises. */
  range: Range;
  /** Centre of the footprint, as [x, z]. */
  position: readonly [x: number, z: number];
  /** Width, height and depth. */
  size: readonly [width: number, height: number, depth: number];
  color: BlockColor;
  shape?: "box" | "cylinder";
  /** Height of the surface the block stands on. */
  base?: number;
}

export default function Block({
  progress,
  range,
  position: [x, z],
  size: [width, height, depth],
  color,
  shape = "box",
  base = 0,
}: BlockProps) {
  const groupRef = useRef<Group>(null);
  const { geometry, material } = useKit();

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const t = within(progress.current, range);
    group.visible = t > 0;
    group.scale.y = Math.max(height * overshoot(t), 0.001);
  });

  return (
    <group
      ref={groupRef}
      visible={false}
      position={[x, base, z]}
      scale-x={width}
      scale-z={depth}
    >
      <mesh geometry={geometry[shape]} material={material[color]} />
      <lineSegments
        geometry={
          shape === "box" ? geometry.boxEdges : geometry.cylinderEdges
        }
        material={material.outline}
      />
    </group>
  );
}
