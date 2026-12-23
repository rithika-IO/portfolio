import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { COLORS, useKit } from "./kit";

/** Grid cells from the origin to the edge. The fog hides the edge itself. */
const EXTENT = 90;

function createGridGeometry() {
  const positions: number[] = [];
  for (let i = -EXTENT; i <= EXTENT; i++) {
    positions.push(i, 0, -EXTENT, i, 0, EXTENT, -EXTENT, 0, i, EXTENT, 0, i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  return geometry;
}

/**
 * The paper. It is drawn first and writes no depth, so pipes and labels can
 * lie on it without flickering.
 */
export default function Floor() {
  const { geometry } = useKit();
  const grid = useMemo(() => createGridGeometry(), []);
  useEffect(() => () => grid.dispose(), [grid]);

  return (
    <>
      <mesh
        geometry={geometry.plane}
        scale={[EXTENT * 2, 1, EXTENT * 2]}
        renderOrder={-2}
      >
        <meshBasicMaterial color={COLORS.cream} depthWrite={false} />
      </mesh>
      <lineSegments geometry={grid} renderOrder={-1}>
        <lineBasicMaterial color={COLORS.gridLine} depthWrite={false} />
      </lineSegments>
    </>
  );
}
