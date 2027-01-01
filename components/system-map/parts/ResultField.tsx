import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { RESULT_COUNTS } from "../scenes/f1Data";
import { HISTORY } from "../scenes/f1Layout";
import { overshoot, within } from "../timeline";
import { COLORS, useKit } from "./kit";

const SIDE = RESULT_COUNTS.length;
const PITCH = HISTORY.size / SIDE;
const HIGHEST = Math.max(...RESULT_COUNTS.flat());
/** Where the colours pass red on their way from dark to brass. */
const MIDDLE_SHARE = 0.55;
/** Part of the time a single bar needs. The rest is the wave across the field. */
const BAR_SHARE = 0.35;

function createBars() {
  const low = new THREE.Color(COLORS.resultLow);
  const middle = new THREE.Color(COLORS.red);
  const high = new THREE.Color(COLORS.brass);

  return RESULT_COUNTS.flatMap((row, finish) =>
    row.flatMap((count, start) => {
      if (count === 0) return [];
      // Most counts are small, so the root spreads their colours out.
      const share = Math.sqrt(count / HIGHEST);
      return {
        x: HISTORY.x + (start - (SIDE - 1) / 2) * PITCH,
        // First place is at the back, where the tallest bar hides nothing.
        z: HISTORY.z + (finish - (SIDE - 1) / 2) * PITCH,
        height: (count / HIGHEST) * HISTORY.height,
        order: 1 - (start + finish) / (2 * (SIDE - 1)),
        color:
          share < MIDDLE_SHARE
            ? low.clone().lerp(middle, share / MIDDLE_SHARE)
            : middle
                .clone()
                .lerp(high, (share - MIDDLE_SHARE) / (1 - MIDDLE_SHARE)),
      };
    }),
  );
}

/** A 3D bar chart: where drivers started against where they finished. */
export default function ResultField({
  progress,
}: {
  progress: RefObject<number>;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const shown = useRef(-1);
  const { geometry } = useKit();
  const bars = useMemo(() => createBars(), []);
  const object = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    bars.forEach(({ color }, index) => mesh.setColorAt(index, color));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    shown.current = -1;
  }, [bars]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = within(progress.current, HISTORY.range);
    mesh.visible = t > 0;
    if (t === shown.current) return;
    shown.current = t;

    bars.forEach(({ x, z, height, order }, index) => {
      const from = order * (1 - BAR_SHARE);
      const grown = overshoot(within(t, [from, from + BAR_SHARE]));
      object.position.set(x, 0, z);
      object.scale.set(PITCH * 0.8, Math.max(height * grown, 0.001), PITCH * 0.8);
      object.updateMatrix();
      mesh.setMatrixAt(index, object.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry.box, undefined, bars.length]}
      visible={false}
      frustumCulled={false}
    >
      <meshLambertMaterial />
    </instancedMesh>
  );
}
