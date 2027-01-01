import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  type BufferGeometry,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { overshoot, within, type Range } from "../timeline";
import { COLORS, useKit, type BlockColor } from "./kit";

/** Size of the light on the floor compared with the block. */
const GLOW_SCALE = 3.4;
const GLOW_OPACITY = 0.36;
/** Bone is so light that it needs far less. */
const BONE_GLOW_OPACITY = 0.16;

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
  const glowRef = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const { geometry, material, cell, texture } = useKit();

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const t = within(progress.current, range);
    group.visible = t > 0;
    group.scale.y = Math.max(height * overshoot(t), 0.001);
    const glow = glowRef.current;
    if (glow) {
      glow.visible = t > 0;
      glow.material.opacity = (color === "bone" ? BONE_GLOW_OPACITY : GLOW_OPACITY) * t;
    }
  });

  return (
    <>
      {color !== "steel" && (
        <mesh
          ref={glowRef}
          visible={false}
          geometry={geometry.plane}
          position={[x, base + 0.006, z]}
          scale={[width * GLOW_SCALE, 1, depth * GLOW_SCALE]}
        >
          <meshBasicMaterial
            map={texture.glow}
            color={COLORS[color]}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      )}
      <group
        ref={groupRef}
        visible={false}
        position={[x, base, z]}
        scale-x={width}
        scale-z={depth}
      >
        <mesh geometry={geometry[shape]} material={cell[shape][color]} />
        <lineSegments
          geometry={
            shape === "box" ? geometry.boxEdges : geometry.cylinderEdges
          }
          material={material.outline}
        />
      </group>
    </>
  );
}
