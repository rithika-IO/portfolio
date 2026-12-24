import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { MathUtils, type Group } from "three";
import type { RacePrediction } from "../scenes/f1Data";
import { CHANCES } from "../scenes/f1Layout";
import { within, type Range } from "../timeline";
import { useKit } from "./kit";
import Label from "./Label";

const NAMES_IN: Range = [CHANCES.range[1] - 0.03, CHANCES.range[1]];

interface ChanceBarsProps {
  progress: RefObject<number>;
  chances: RacePrediction["chances"];
}

/** Votes for the five favourites, as round bars. Green is the model's pick. */
export default function ChanceBars({ progress, chances }: ChanceBarsProps) {
  const groupRef = useRef<Group>(null);
  const { geometry, material } = useKit();

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const t = within(progress.current, CHANCES.range);
    group.visible = t > 0;
    group.children.forEach((bar, index) => {
      // A driver with one or two votes still gets a visible disc.
      const height = Math.max((chances[index].votes / 100) * CHANCES.height, 0.06);
      bar.scale.y = MathUtils.damp(bar.scale.y, Math.max(height * t, 0.001), 8, delta);
    });
  });

  const xOf = (index: number) =>
    CHANCES.x + (index - (chances.length - 1) / 2) * CHANCES.spacing;

  return (
    <>
      <group ref={groupRef} visible={false}>
        {chances.map((_, index) => (
          <group
            key={index}
            position={[xOf(index), 0, CHANCES.z]}
            scale={[0.95, 0.001, 0.95]}
          >
            <mesh
              geometry={geometry.cylinder}
              material={index === 0 ? material.green : material.teal}
            />
            <lineSegments
              geometry={geometry.cylinderEdges}
              material={material.outline}
            />
          </group>
        ))}
      </group>
      {chances.map(({ code, votes }, index) => (
        <Label
          key={index}
          progress={progress}
          range={NAMES_IN}
          text={`${code}\n${votes}`}
          position={[xOf(index), CHANCES.z + 1.5]}
          size={0.55}
        />
      ))}
    </>
  );
}
