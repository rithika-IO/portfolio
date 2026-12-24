import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  type BufferGeometry,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { within, type Range } from "../timeline";
import { COLORS, useKit, type BlockColor } from "./kit";

interface GlowProps {
  progress: RefObject<number>;
  range: Range;
  position: readonly [x: number, z: number];
  /** Diameter of the light on the floor. */
  size: number;
  color: BlockColor;
  opacity?: number;
}

/** Light on the floor around something that is not a Block. */
export default function Glow({
  progress,
  range,
  position: [x, z],
  size,
  color,
  opacity = 0.35,
}: GlowProps) {
  const meshRef = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const { geometry, texture } = useKit();

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = within(progress.current, range);
    mesh.visible = t > 0;
    mesh.material.opacity = opacity * t;
  });

  return (
    <mesh
      ref={meshRef}
      visible={false}
      geometry={geometry.plane}
      position={[x, 0.006, z]}
      scale={[size, 1, size]}
    >
      <meshBasicMaterial
        map={texture.glow}
        color={COLORS[color]}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </mesh>
  );
}
