import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import { MAX_RESTARTS, type SimService } from "../scenes/stackSimulation";
import { overshoot, within, type Range } from "../timeline";
import { COLORS, useKit, type BlockColor } from "./kit";

/** Height left standing when a service is down. */
const DOWN_HEIGHT = 0.07;
const PIP_GAP = 0.4;

interface ServiceProps {
  progress: RefObject<number>;
  range: Range;
  position: readonly [x: number, z: number];
  size: readonly [width: number, height: number, depth: number];
  color: BlockColor;
  /** Read every frame, so the tower can fall and come back. */
  readState: () => SimService;
}

/** A tower that stands while its service runs, with one light per restart. */
export default function Service({
  progress,
  range,
  position: [x, z],
  size: [width, height, depth],
  color,
  readState,
}: ServiceProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const glowRef =
    useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(null);
  const pipsRef = useRef<THREE.Group>(null);
  const standing = useRef(1);
  const { geometry, material, cell, texture } = useKit();

  useFrame((_, delta) => {
    const group = groupRef.current;
    const body = bodyRef.current;
    const glow = glowRef.current;
    const pips = pipsRef.current;
    if (!group || !body || !glow || !pips) return;

    const t = within(progress.current, range);
    const { state, attempt } = readState();
    const isUp = state === "running";
    // Falls faster than it gets up.
    standing.current = THREE.MathUtils.damp(
      standing.current,
      isUp ? 1 : DOWN_HEIGHT,
      isUp ? 7 : 16,
      delta,
    );

    group.visible = t > 0;
    group.scale.y = Math.max(height * overshoot(t) * standing.current, 0.001);
    body.material = isUp ? cell.box[color] : cell.box.steel;
    glow.visible = t > 0;
    glow.material.opacity = 0.5 * t * standing.current;

    pips.children.forEach((pip, index) => {
      // Only the restarts of this streak are shown.
      pip.visible = t === 1 && index < attempt;
    });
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
          color={COLORS[color]}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <group
        ref={groupRef}
        visible={false}
        position={[x, 0, z]}
        scale-x={width}
        scale-z={depth}
      >
        <mesh ref={bodyRef} geometry={geometry.box} material={cell.box[color]} />
        <lineSegments
          geometry={geometry.boxEdges}
          material={material.outline}
        />
      </group>
      <group ref={pipsRef} position={[x + width / 2 + 1, 0, z + 0.8]}>
        {Array.from({ length: MAX_RESTARTS }, (_, index) => (
          <mesh
            key={index}
            visible={false}
            geometry={geometry.box}
            material={material.red}
            position-z={-index * PIP_GAP}
            scale={0.26}
          />
        ))}
      </group>
    </>
  );
}
