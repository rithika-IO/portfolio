import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group, Mesh } from "three";
import { OUTPUT_PATHS, RUNNING_FROM, SERVICES } from "../scenes/stackrunLayout";
import {
  LINE_TRAVEL_SECONDS,
  type StackSimulation,
} from "../scenes/stackSimulation";
import { useKit } from "./kit";
import { pathLength, pointAt } from "./path";

/** More than can ever be on the way at once. */
const POOL_SIZE = 8;
const LENGTHS = OUTPUT_PATHS.map(pathLength);

interface LogLinesProps {
  progress: RefObject<number>;
  simulation: StackSimulation;
}

/** Lines of output, travelling from each service to the terminal. */
export default function LogLines({ progress, simulation }: LogLinesProps) {
  const poolRef = useRef<Group>(null);
  const { geometry, material } = useKit();

  useFrame(() => {
    if (!poolRef.current) return;
    poolRef.current.visible = progress.current >= RUNNING_FROM;
    poolRef.current.children.forEach((child, index) => {
      const line = simulation.lines[index];
      child.visible = line !== undefined;
      if (!line) return;
      const t = line.age / LINE_TRAVEL_SECONDS;
      pointAt(OUTPUT_PATHS[line.service], t * LENGTHS[line.service], child.position);
      (child as Mesh).material = material[SERVICES[line.service].color];
    });
  });

  return (
    <group ref={poolRef}>
      {Array.from({ length: POOL_SIZE }, (_, index) => (
        <mesh
          key={index}
          visible={false}
          geometry={geometry.box}
          material={material.cream}
          scale={[0.42, 0.3, 0.42]}
        />
      ))}
    </group>
  );
}
