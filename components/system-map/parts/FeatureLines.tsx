import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { FEATURES, FOREST, HISTORY } from "../scenes/f1Layout";
import { within } from "../timeline";
import { COLORS } from "./kit";

/** The model learns from 11 facts about each driver and race. */
const COUNT = 11;
const SEGMENTS = 40;
const RADIAL_SEGMENTS = 6;
const INDICES_PER_SEGMENT = RADIAL_SEGMENTS * 6;
const LINE_COLORS = [COLORS.coral, COLORS.yellow, COLORS.teal, COLORS.cream];

function createLine(index: number) {
  const side = index / (COUNT - 1) - 0.5;
  const middle = (FEATURES.from + FEATURES.to) / 2;
  // The lines swap sides on the way, like threads twisted into a rope.
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(FEATURES.from, 0.1, FEATURES.z + side * HISTORY.size * 0.9),
      new THREE.Vector3(middle - 0.6, 0.9, FEATURES.z + side * 2.6),
      new THREE.Vector3(middle + 0.6, 0.9, FEATURES.z - side * 2.6),
      new THREE.Vector3(FEATURES.to, 0.1, FEATURES.z - side * FOREST.size * 0.9),
    ]),
    SEGMENTS,
    0.045,
    RADIAL_SEGMENTS,
  );
}

/** Eleven lines that carry the features from the history to the trees. */
export default function FeatureLines({
  progress,
}: {
  progress: RefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const lines = useMemo(
    () => Array.from({ length: COUNT }, (_, index) => createLine(index)),
    [],
  );
  useEffect(() => () => lines.forEach((line) => line.dispose()), [lines]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const t = within(progress.current, FEATURES.range);
    group.visible = t > 0;
    group.children.forEach((child, index) => {
      // Each line leaves a little after the one before it.
      const from = (index / COUNT) * 0.4;
      const drawn = within(t, [from, from + 0.6]);
      (child as THREE.Mesh).geometry.setDrawRange(
        0,
        Math.ceil(SEGMENTS * drawn) * INDICES_PER_SEGMENT,
      );
    });
  });

  return (
    <group ref={groupRef} visible={false}>
      {lines.map((line, index) => (
        <mesh key={index} geometry={line}>
          <meshBasicMaterial color={LINE_COLORS[index % LINE_COLORS.length]} />
        </mesh>
      ))}
    </group>
  );
}
