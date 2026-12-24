import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group, Mesh } from "three";
import { SERVICES, TERMINAL } from "../scenes/stackrunLayout";
import {
  VISIBLE_ROWS,
  type StackSimulation,
} from "../scenes/stackSimulation";
import { overshoot, within } from "../timeline";
import { useKit } from "./kit";

/** Leans back, so the rows are easy to read from above. */
const LEAN = -0.75;
const PADDING = 0.5;
const PREFIX_WIDTH = 1.1;
const ROW_HEIGHT = (TERMINAL.height - PADDING * 2) / VISIBLE_ROWS;

interface TerminalProps {
  progress: RefObject<number>;
  simulation: StackSimulation;
}

/** The merged output: a coloured prefix per service, stackrun in coral. */
export default function Terminal({ progress, simulation }: TerminalProps) {
  const groupRef = useRef<Group>(null);
  const rowsRef = useRef<Group>(null);
  const { geometry, material } = useKit();

  useFrame(() => {
    const group = groupRef.current;
    const rows = rowsRef.current;
    if (!group || !rows) return;
    const t = within(progress.current, TERMINAL.range);
    group.visible = t > 0;
    group.scale.y = Math.max(overshoot(t), 0.001);

    rows.children.forEach((row, index) => {
      const entry = simulation.rows[index];
      row.visible = entry !== undefined;
      if (!entry) return;
      const [prefix, text] = row.children as Mesh[];
      const { service, length } = entry;
      prefix.material =
        service === -1 ? material.coral : material[SERVICES[service].color];
      text.material = service === -1 ? material.coral : material.cream;
      const room = TERMINAL.width - PADDING * 2 - PREFIX_WIDTH - 0.3;
      text.scale.x = room * length;
      text.position.x = PREFIX_WIDTH + 0.3 + (room * length) / 2;
    });
  });

  return (
    <group
      ref={groupRef}
      visible={false}
      position={[TERMINAL.x, 0, TERMINAL.z]}
      rotation-x={LEAN}
    >
      <group scale={[TERMINAL.width, TERMINAL.height, 0.25]}>
        <mesh geometry={geometry.box} material={material.steel} />
        <lineSegments
          geometry={geometry.boxEdges}
          material={material.outline}
        />
      </group>
      <group
        ref={rowsRef}
        position={[
          -TERMINAL.width / 2 + PADDING,
          TERMINAL.height - PADDING - ROW_HEIGHT,
          0.16,
        ]}
      >
        {Array.from({ length: VISIBLE_ROWS }, (_, index) => (
          <group key={index} visible={false} position-y={-index * ROW_HEIGHT}>
            <mesh
              geometry={geometry.box}
              material={material.cream}
              position-x={PREFIX_WIDTH / 2}
              scale={[PREFIX_WIDTH, 0.2, 0.04]}
            />
            <mesh
              geometry={geometry.box}
              material={material.cream}
              scale={[1, 0.13, 0.04]}
            />
          </group>
        ))}
      </group>
    </group>
  );
}
