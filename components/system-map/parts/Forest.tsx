import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { FOREST } from "../scenes/f1Layout";
import { overshoot, within } from "../timeline";
import { COLORS } from "./kit";

const SIDE = 10;
const PITCH = FOREST.size / SIDE;
const OFF = new THREE.Color(COLORS.treeOff);
const ON = new THREE.Color(COLORS.cyan);

/** Repeatable pseudo random number in 0..1, so every visit looks the same. */
function noise(seed: number) {
  const value = Math.sin(seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function createTrees() {
  const trees = Array.from({ length: SIDE * SIDE }, (_, index) => ({
    x: FOREST.x + ((index % SIDE) - (SIDE - 1) / 2) * PITCH,
    z: FOREST.z + (Math.floor(index / SIDE) - (SIDE - 1) / 2) * PITCH,
    height: 0.95 + noise(index + 1) * 0.5,
    turn: noise(index + 0.5) * Math.PI,
    order: (index % SIDE) / (SIDE - 1),
  }));
  // The data says how many trees voted for a driver, not which ones, so the
  // voters are spread over the forest in a fixed shuffled order.
  return trees
    .map((tree, index) => ({ tree, key: noise(index + 0.25) }))
    .sort((a, b) => a.key - b.key)
    .map(({ tree }) => tree);
}

/** A trunk and two layers of branches, turned around the middle. */
function createTreeGeometry() {
  const outline = [
    [0, 0],
    [0.05, 0],
    [0.05, 0.2],
    [0.25, 0.2],
    [0.11, 0.58],
    [0.19, 0.58],
    [0, 1],
  ];
  return new THREE.LatheGeometry(
    outline.map(([x, y]) => new THREE.Vector2(x, y)),
    7,
  );
}

interface ForestProps {
  progress: RefObject<number>;
  /** How many of the 100 trees voted for the driver the model picked. */
  votes: number;
}

/** The random forest: one small tree for each decision tree in the model. */
export default function Forest({ progress, votes }: ForestProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const grownRef = useRef(-1);
  /** How far each tree is lit, from 0 to 1. */
  const litRef = useRef(new Float32Array(SIDE * SIDE));
  const { trees, geometry, object, color } = useMemo(
    () => ({
      trees: createTrees(),
      geometry: createTreeGeometry(),
      object: new THREE.Object3D(),
      color: new THREE.Color(),
    }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const grown = within(progress.current, FOREST.range);
    mesh.visible = grown > 0;
    const voters = Math.round(votes * within(progress.current, FOREST.votes));

    let hasChanged = grown !== grownRef.current;
    grownRef.current = grown;
    const levels = litRef.current;
    for (let i = 0; i < levels.length; i++) {
      const target = i < voters ? 1 : 0;
      if (levels[i] === target) continue;
      const next = THREE.MathUtils.damp(levels[i], target, 7, delta);
      levels[i] = Math.abs(next - target) < 0.005 ? target : next;
      hasChanged = true;
    }
    if (!hasChanged) return;

    trees.forEach(({ x, z, height, turn, order }, index) => {
      const size = overshoot(within(grown, [order * 0.6, order * 0.6 + 0.4]));
      const level = levels[index];
      object.position.set(x, 0, z);
      object.rotation.set(0, turn, 0);
      object.scale.set(size, Math.max(height * size * (1 + level * 0.25), 0.001), size);
      object.updateMatrix();
      mesh.setMatrixAt(index, object.matrix);
      mesh.setColorAt(index, color.copy(OFF).lerp(ON, level));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, trees.length]}
      visible={false}
      frustumCulled={false}
    >
      <meshLambertMaterial flatShading />
    </instancedMesh>
  );
}
