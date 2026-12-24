import { useKit } from "./kit";
import type { BlockProps } from "./Block";

const LIFT = 0.01;

type FootprintProps = Pick<BlockProps, "position" | "size" | "shape">;

/** Outline of a block's base, drawn on the floor before the block rises. */
export default function Footprint({
  position: [x, z],
  size: [width, , depth],
  shape = "box",
}: FootprintProps) {
  const { geometry, material } = useKit();

  return (
    <lineSegments
      geometry={
        shape === "box" ? geometry.boxFootprint : geometry.cylinderFootprint
      }
      material={material.footprint}
      position={[x, LIFT, z]}
      scale={[width, 1, depth]}
    />
  );
}
