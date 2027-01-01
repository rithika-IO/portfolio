import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  type BufferGeometry,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import type { SimWorker } from "../scenes/jobSimulation";
import { overshoot, within, type Range } from "../timeline";
import { COLORS, useKit } from "./kit";

interface WorkerProps {
  progress: RefObject<number>;
  range: Range;
  position: readonly [x: number, z: number];
  size: readonly [width: number, height: number, depth: number];
  /** Read every frame, so the worker can show that it is busy or down. */
  readState: () => SimWorker;
}

/** A block that works, crashes and comes back. */
export default function Worker({
  progress,
  range,
  position: [x, z],
  size: [width, height, depth],
  readState,
}: WorkerProps) {
  const groupRef = useRef<Group>(null);
  const bodyRef = useRef<Mesh>(null);
  const glowRef = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const { geometry, material, cell, texture } = useKit();

  useFrame(({ clock }) => {
    const group = groupRef.current;
    const body = bodyRef.current;
    const glow = glowRef.current;
    if (!group || !body || !glow) return;

    const t = within(progress.current, range);
    const { isDown, job } = readState();
    const pulse = job && !isDown ? Math.sin(clock.elapsedTime * 9) * 0.03 : 0;

    group.visible = t > 0;
    group.scale.y = Math.max(height * (overshoot(t) + pulse), 0.001);
    // Sinks to one side when it crashes.
    group.rotation.z = isDown ? -0.13 : 0;
    body.material = isDown ? cell.box.steel : cell.box.ember;
    glow.visible = t > 0;
    glow.material.opacity = isDown ? 0 : t * (job ? 0.6 : 0.25);
  });

  return (
    <>
      <mesh
        ref={glowRef}
        visible={false}
        geometry={geometry.plane}
        position={[x, 0.006, z]}
        scale={[width * 3.2, 1, depth * 3.2]}
      >
        <meshBasicMaterial
          map={texture.glow}
          color={COLORS.ember}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
      <group
        ref={groupRef}
        visible={false}
        position={[x, 0, z]}
        scale-x={width}
        scale-z={depth}
      >
        <mesh ref={bodyRef} geometry={geometry.box} material={cell.box.ember} />
        <lineSegments
          geometry={geometry.boxEdges}
          material={material.outline}
        />
      </group>
    </>
  );
}
