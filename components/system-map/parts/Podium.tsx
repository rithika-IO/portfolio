import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { LatheGeometry, Vector2, type Group } from "three";
import type { RacePrediction } from "../scenes/f1Data";
import { PODIUM } from "../scenes/f1Layout";
import { overshoot, within, type Range } from "../timeline";
import Block from "./Block";
import { useKit } from "./kit";
import Label from "./Label";

const STEP = { width: 1.9, depth: 1.7 };
const [START, END] = PODIUM.range;

/** Third place rises first and the winner last, as at a real ceremony. */
const PLACES = [
  { offset: 0, height: 1.9, color: "green", range: [END - 0.03, END] },
  { offset: -1, height: 1.25, color: "cream", range: [START + 0.02, END - 0.02] },
  { offset: 1, height: 0.8, color: "orange", range: [START, END - 0.04] },
] as const;

const TROPHY_IN: Range = [END - 0.005, END + 0.03];
const NAMES_IN: Range = [END - 0.01, END + 0.02];

/** A cup on a foot, turned around the middle. */
function createTrophyGeometry() {
  const outline = [
    [0, 0],
    [0.34, 0],
    [0.34, 0.12],
    [0.1, 0.2],
    [0.08, 0.5],
    [0.3, 0.66],
    [0.42, 0.95],
    [0.45, 1.3],
    [0.37, 1.3],
    [0.3, 0.9],
    [0, 0.75],
  ];
  return new LatheGeometry(
    outline.map(([x, y]) => new Vector2(x, y)),
    24,
  );
}

interface PodiumProps {
  progress: RefObject<number>;
  race: RacePrediction;
}

/** Who really finished on the podium, to compare with the prediction. */
export default function Podium({ progress, race }: PodiumProps) {
  const trophyRef = useRef<Group>(null);
  const { material } = useKit();
  const trophy = useMemo(() => createTrophyGeometry(), []);
  useEffect(() => () => trophy.dispose(), [trophy]);

  useFrame(({ clock }) => {
    const group = trophyRef.current;
    if (!group) return;
    const t = within(progress.current, TROPHY_IN);
    group.visible = t > 0;
    group.scale.setScalar(Math.max(overshoot(t), 0.001));
    group.position.y = PLACES[0].height + 0.12 + Math.sin(clock.elapsedTime * 1.6) * 0.06;
  });

  return (
    <>
      {PLACES.map(({ offset, height, color, range }) => (
        <Block
          key={offset}
          progress={progress}
          range={range}
          position={[PODIUM.x + offset * STEP.width, PODIUM.z]}
          size={[STEP.width, height, STEP.depth]}
          color={color}
        />
      ))}
      <group ref={trophyRef} visible={false} position={[PODIUM.x, 0, PODIUM.z]}>
        <mesh geometry={trophy} material={material.yellow} />
      </group>
      {race.podium.map((code, index) => (
        <Label
          key={index}
          progress={progress}
          range={NAMES_IN}
          text={code}
          position={[PODIUM.x + PLACES[index].offset * STEP.width, PODIUM.z + 1.5]}
          size={0.6}
        />
      ))}
      <Label
        progress={progress}
        range={NAMES_IN}
        text={`${race.name.toUpperCase()} 2026`}
        position={[PODIUM.x, PODIUM.z + 2.6]}
        size={0.85}
      />
    </>
  );
}
