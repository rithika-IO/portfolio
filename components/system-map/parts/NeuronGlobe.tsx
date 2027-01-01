import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { GLOBE } from "../scenes/axonLayout";
import { NEURONS } from "../scenes/axonNetwork";
import { overshoot, smooth, within, type Range } from "../timeline";
import { COLORS } from "./kit";

/** Part of the signal's way at which it passes the neurons. */
export const NEURONS_AT: Range = [0.38, 0.55];

const OFF = new THREE.Color(COLORS.neuronOff);
const ON = new THREE.Color(COLORS.neuronOn);
const LEARNING = new THREE.Color(COLORS.red);
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Spreads the neurons evenly over the globe, like seeds on a sunflower. */
export function neuronPosition(index: number) {
  const y = 1 - (2 * (index + 0.5)) / NEURONS;
  const ring = Math.sqrt(1 - y * y);
  return new THREE.Vector3(
    GLOBE.x + Math.cos(index * GOLDEN_ANGLE) * ring * GLOBE.radius,
    GLOBE.y + y * GLOBE.radius,
    GLOBE.z + Math.sin(index * GOLDEN_ANGLE) * ring * GLOBE.radius,
  );
}

interface NeuronGlobeProps {
  progress: RefObject<number>;
  /** How far the signal is, 0..1. */
  forward: RefObject<number>;
  /** How far learning has run back, 0..1. */
  backward: RefObject<number>;
  neurons: ArrayLike<number>;
}

/** The hidden layer. Neurons that respond to the image grow and light up. */
export default function NeuronGlobe({
  progress,
  forward,
  backward,
  neurons,
}: NeuronGlobeProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { geometry, positions, object, color } = useMemo(
    () => ({
      geometry: new THREE.SphereGeometry(0.13, 14, 10),
      positions: Array.from({ length: NEURONS }, (_, i) => neuronPosition(i)),
      object: new THREE.Object3D(),
      color: new THREE.Color(),
    }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const highest = useMemo(
    () => Math.max(...Array.from(neurons), 0.001),
    [neurons],
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const grown = within(progress.current, GLOBE.range);
    mesh.visible = grown > 0;
    if (!mesh.visible) return;

    const lit = smooth(within(forward.current, NEURONS_AT));
    // Strongest while the wave passes the middle of its way.
    const learning = Math.max(1 - Math.abs(backward.current - 0.5) * 6, 0);
    positions.forEach((position, index) => {
      const from = (index / NEURONS) * 0.7;
      const size = overshoot(within(grown, [from, from + 0.3]));
      const level = (neurons[index] / highest) * lit;
      object.position.copy(position);
      object.scale.setScalar(Math.max(size * (1 + level * 1.1), 0.0001));
      object.updateMatrix();
      mesh.setMatrixAt(index, object.matrix);
      color.copy(OFF).lerp(ON, level).lerp(LEARNING, learning * 0.85);
      mesh.setColorAt(index, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, NEURONS]}
      visible={false}
      frustumCulled={false}
    >
      <meshLambertMaterial />
    </instancedMesh>
  );
}
