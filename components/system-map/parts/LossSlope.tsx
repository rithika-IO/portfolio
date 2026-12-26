import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { LOSSES } from "../scenes/axonData";
import { SLOPE } from "../scenes/axonLayout";
import { overshoot, smooth, within } from "../timeline";
import { useKit } from "./kit";

const BALL_RADIUS = 0.36;

/** The loss as a curve through the five measured points. */
function createCurve() {
  const step = SLOPE.width / (LOSSES.length - 1);
  return new THREE.SplineCurve(
    LOSSES.map(
      (loss, epoch) => new THREE.Vector2(epoch * step, loss * SLOPE.scale),
    ),
  );
}

function createSlopeGeometry(curve: THREE.SplineCurve) {
  const shape = new THREE.Shape([
    new THREE.Vector2(0, 0),
    ...curve.getPoints(48),
    new THREE.Vector2(SLOPE.width, 0),
  ]);
  return new THREE.ExtrudeGeometry(shape, {
    depth: SLOPE.depth,
    bevelEnabled: false,
  }).translate(0, 0, -SLOPE.depth / 2);
}

/** A slope as steep as the loss fell, with a ball that rolls down it. */
export default function LossSlope({
  progress,
}: {
  progress: RefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ballRef = useRef<THREE.Mesh>(null);
  const { material } = useKit();
  const { curve, slope, edges, ball } = useMemo(() => {
    const curve = createCurve();
    const slope = createSlopeGeometry(curve);
    return {
      curve,
      slope,
      edges: new THREE.EdgesGeometry(slope, 25),
      ball: new THREE.SphereGeometry(BALL_RADIUS, 24, 16),
    };
  }, []);
  useEffect(
    () => () => [slope, edges, ball].forEach((geometry) => geometry.dispose()),
    [slope, edges, ball],
  );

  useFrame(() => {
    const group = groupRef.current;
    const mesh = ballRef.current;
    if (!group || !mesh) return;
    const grown = within(progress.current, SLOPE.range);
    group.visible = grown > 0;
    group.scale.y = Math.max(overshoot(grown), 0.001);

    const t = smooth(within(progress.current, SLOPE.roll));
    const point = curve.getPointAt(t);
    const direction = curve.getTangentAt(t);
    // Sits on the surface: one radius away from it, at a right angle.
    mesh.position.set(
      point.x - direction.y * BALL_RADIUS,
      point.y + direction.x * BALL_RADIUS,
      0,
    );
  });

  return (
    <group
      ref={groupRef}
      visible={false}
      position={[SLOPE.left, 0, SLOPE.z]}
    >
      <mesh geometry={slope} material={material.coral} />
      <lineSegments geometry={edges} material={material.outline} />
      <mesh ref={ballRef} geometry={ball} material={material.cream} />
    </group>
  );
}
