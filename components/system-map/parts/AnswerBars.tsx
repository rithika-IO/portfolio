import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { ANSWER_BARS } from "../scenes/axonLayout";
import { ANSWERS, rank } from "../scenes/axonNetwork";
import { smooth, within, type Range } from "../timeline";
import { useKit } from "./kit";
import Label from "./Label";

/** Part of the signal's way at which it reaches the answers. */
const ANSWERS_AT: Range = [0.85, 1];
const LOWEST = 0.08;

interface AnswerBarsProps {
  progress: RefObject<number>;
  forward: RefObject<number>;
  chances: ArrayLike<number>;
}

/** One six-sided bar per digit. The yellow one is the network's answer. */
export default function AnswerBars({
  progress,
  forward,
  chances,
}: AnswerBarsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { material } = useKit();
  const geometry = useMemo(
    () => new THREE.CylinderGeometry(0.5, 0.5, 1, 6).translate(0, 0.5, 0),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const best = rank(chances)[0].digit;

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const grown = within(progress.current, ANSWER_BARS.range);
    group.visible = grown > 0;
    const arrived = smooth(within(forward.current, ANSWERS_AT));
    group.children.forEach((bar, digit) => {
      const height =
        (LOWEST + chances[digit] * ANSWER_BARS.height * arrived) * grown;
      bar.scale.y = THREE.MathUtils.damp(
        bar.scale.y,
        Math.max(height, 0.001),
        10,
        delta,
      );
    });
  });

  const digits = Array.from({ length: ANSWERS }, (_, digit) => ({
    digit,
    x: ANSWER_BARS.x + (digit - (ANSWERS - 1) / 2) * ANSWER_BARS.spacing,
  }));

  return (
    <>
      <group ref={groupRef} visible={false}>
        {digits.map(({ digit, x }) => (
          <mesh
            key={digit}
            geometry={geometry}
            material={digit === best ? material.yellow : material.teal}
            position={[x, 0, ANSWER_BARS.z]}
            scale={[0.7, 0.001, 0.7]}
          />
        ))}
      </group>
      {digits.map(({ digit, x }) => (
        <Label
          key={digit}
          progress={progress}
          range={ANSWER_BARS.range}
          text={String(digit)}
          position={[x, ANSWER_BARS.z + 1.05]}
          size={0.75}
        />
      ))}
    </>
  );
}
