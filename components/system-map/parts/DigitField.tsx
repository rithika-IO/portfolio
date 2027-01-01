import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { DIGIT } from "../scenes/axonLayout";
import { PIXELS, SIDE } from "../scenes/axonNetwork";
import { smooth, within } from "../timeline";
import { COLORS, useKit } from "./kit";

const PITCH = DIGIT.size / SIDE;
const EMPTY = new THREE.Color(COLORS.digitEmpty);
const INK = new THREE.Color(COLORS.bone);
/** Height of a pixel without ink, so the grid itself is visible. */
const BASE = 0.05;

interface DigitFieldProps {
  progress: RefObject<number>;
  image: ArrayLike<number>;
}

/** The image the network looks at: more ink makes a taller pillar. */
export default function DigitField({ progress, image }: DigitFieldProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const grownRef = useRef(-1);
  /** The ink on show. It follows the image, so digits melt into each other. */
  const inkRef = useRef(new Float32Array(PIXELS));
  const { geometry } = useKit();
  const { object, color } = useMemo(
    () => ({ object: new THREE.Object3D(), color: new THREE.Color() }),
    [],
  );

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const grown = within(progress.current, DIGIT.range);
    mesh.visible = grown > 0;

    let hasChanged = grown !== grownRef.current;
    grownRef.current = grown;
    const ink = inkRef.current;
    for (let i = 0; i < PIXELS; i++) {
      if (ink[i] === image[i]) continue;
      const next = THREE.MathUtils.damp(ink[i], image[i], 8, delta);
      ink[i] = Math.abs(next - image[i]) < 0.005 ? image[i] : next;
      // The array holds float32, which may round the value it was given.
      hasChanged ||= Math.abs(ink[i] - image[i]) > 1e-6;
    }
    if (!hasChanged) return;

    for (let i = 0; i < PIXELS; i++) {
      const row = Math.floor(i / SIDE);
      // Built row by row from the top, like the bytes in the file.
      const from = (row / SIDE) * 0.7;
      const t = smooth(within(grown, [from, from + 0.3]));
      object.position.set(
        DIGIT.x + ((i % SIDE) - (SIDE - 1) / 2) * PITCH,
        0,
        DIGIT.z + (row - (SIDE - 1) / 2) * PITCH,
      );
      object.scale.set(
        PITCH * 0.84,
        Math.max((BASE + ink[i] * DIGIT.height) * t, 0.0001),
        PITCH * 0.84,
      );
      object.updateMatrix();
      mesh.setMatrixAt(i, object.matrix);
      mesh.setColorAt(i, color.copy(EMPTY).lerp(INK, ink[i]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry.box, undefined, PIXELS]}
      visible={false}
      frustumCulled={false}
    >
      <meshLambertMaterial />
    </instancedMesh>
  );
}
