import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import type { BufferGeometry, Mesh } from "three";
import { within, type Range } from "../timeline";
import { useKit } from "./kit";
import Packet from "./Packet";
import { createPipeGeometry, type Point } from "./path";

const VERTICES_PER_QUAD = 6;

export interface PipeProps {
  progress: RefObject<number>;
  /** When the pipe draws itself. Packets start once it is complete. */
  range: Range;
  points: readonly Point[];
  dashed?: boolean;
  /** Set to false when the scene moves its own objects along the pipe. */
  hasPacket?: boolean;
}

export default function Pipe({
  progress,
  range,
  points,
  dashed = false,
  hasPacket = true,
}: PipeProps) {
  const meshRef = useRef<Mesh<BufferGeometry>>(null);
  const { material } = useKit();
  const geometry = useMemo(
    () => createPipeGeometry(points, dashed),
    [points, dashed],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = within(progress.current, range);
    const quads =
      mesh.geometry.getAttribute("position").count / VERTICES_PER_QUAD;
    mesh.visible = t > 0;
    mesh.geometry.setDrawRange(0, Math.ceil(quads * t) * VERTICES_PER_QUAD);
  });

  return (
    <>
      <mesh
        ref={meshRef}
        visible={false}
        geometry={geometry}
        material={material.pipe}
      />
      {hasPacket && (
        <Packet progress={progress} startsAt={range[1]} points={points} />
      )}
    </>
  );
}
