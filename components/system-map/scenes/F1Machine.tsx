import { useRef, type RefObject } from "react";
import * as THREE from "three";
import { offsetPath, type Spot, type Vector } from "@/lib/dots/metal";
import Machine from "../parts/Machine";
import { createMachineBuilder, FIXED } from "../parts/machineBuilder";
import type { MachineRig } from "../parts/machineRig";
import { within } from "../timeline";
import {
  CHANCES,
  FEATURES,
  FOREST,
  HISTORY,
  LIGHTS_ON,
  PIPES,
  PODIUM,
} from "./f1Layout";

/** One gear behind each of the five favourites. */
const FAVOURITES = 5;

/** Parts that move in their own way. */
const PART = {
  /** The ring that the eleven features pass through. */
  coupling: 1,
  /** The large wheel behind the podium. */
  wheel: 2,
  /** The two lights that drive round the track. */
  cars: [3, 4],
  /** The first of the gears. The others follow. */
  gears: 5,
} as const;

const GEAR = { radius: 0.62, tooth: 0.11, teeth: 18, z: CHANCES.z - 0.95, y: 0.95 };
const WHEEL = { x: PODIUM.x, y: 2.5, z: PODIUM.z - 1.5, radius: 2.6 };

/** The corners of a track around all four charts, with its curves. */
const TRACK = new THREE.CatmullRomCurve3(
  (
    [
      [-4.5, 9.2], [2, 9.3], [8.6, 9.2], [11.6, 7.2], [11.8, 2],
      [11.3, -3.2], [11.9, -7.8], [9.4, -10.3], [4.6, -9.7], [0.6, -10.5],
      [-4, -10.3], [-6.9, -7.6], [-7.1, -3.4], [-7.7, 1.2], [-7.3, 6.8],
    ] as const
  ).map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true,
  "catmullrom",
  0.6,
);
const TRACK_WIDTH = 1.15;
const LAP_SPEED = 0.16;

const xOfChance = (index: number) =>
  CHANCES.x + (index - (FAVOURITES - 1) / 2) * CHANCES.spacing;

function build() {
  const builder = createMachineBuilder(0.15);
  const { band, box, channel, column, line, marks, pillar, strip, tray } = builder;

  const middle = TRACK.getSpacedPoints(110)
    .slice(0, -1)
    .map(({ x, z }): Spot => [x, z]);
  for (const side of [-1, 1]) {
    const kerb = offsetPath(middle, (side * TRACK_WIDTH) / 2, true);
    strip(FIXED, kerb, 0.16, 0.22, { closed: true });
  }
  for (const part of PART.cars) {
    box(part, [-0.34, 0, -0.13], [0.68, 0.14, 0.26], 1.3);
  }

  tray([HISTORY.x, HISTORY.z], [HISTORY.size, HISTORY.size], { height: 0.4, posts: 1.5 });
  tray([FOREST.x, FOREST.z], [FOREST.size, FOREST.size], { height: 0.4, posts: 1.5 });
  band({ part: PART.coupling, inner: 0.56, outer: 0.8, depth: 0.34, teeth: 22, tooth: 0.1 });

  for (let i = 0; i < FAVOURITES; i++) {
    const part = PART.gears + i;
    band({
      part,
      inner: 0.3,
      outer: GEAR.radius,
      depth: 0.22,
      teeth: GEAR.teeth,
      tooth: GEAR.tooth,
    });
    for (let spoke = 0; spoke < 5; spoke++) {
      const angle = (spoke * Math.PI * 2) / 5;
      const end: Vector = [Math.cos(angle) * 0.3, Math.sin(angle) * 0.3, 0.11];
      line(part, 30, [0, 0, 0.11], end);
    }
    column(FIXED, [xOfChance(i), 0, CHANCES.z], 0.62, 0.04);
  }
  for (const side of [-1, 1]) {
    pillar([CHANCES.x + side * 3.75, GEAR.z], 0.22, 2);
  }
  tray([CHANCES.x, CHANCES.z], [CHANCES.spacing * FAVOURITES, 1.35]);

  tray([PODIUM.x, PODIUM.z], [5.7, 1.7]);
  band({
    part: PART.wheel,
    inner: WHEEL.radius - 0.4,
    outer: WHEEL.radius,
    depth: 0.28,
    teeth: 64,
    tooth: 0.16,
  });
  marks(PART.wheel, 90, WHEEL.radius - 0.06, 0.2, 0.145);
  for (const side of [-1, 1]) {
    pillar([WHEEL.x + side * (WHEEL.radius + 0.5), WHEEL.z], 0.2, 2.7);
  }

  PIPES.forEach(({ points }) => channel(points));
  return builder.finish();
}

const LIGHT = { history: 0, forest: 1, chances: 2, podium: 3, cars: [4, 5] } as const;
const LIGHTS: readonly Vector[] = [
  [HISTORY.x - 1, 2.4, HISTORY.z - 1],
  [FOREST.x, 1.9, FOREST.z],
  [xOfChance(0), 2.2, CHANCES.z + 0.2],
  [PODIUM.x, 2.7, PODIUM.z],
  [0, 0, 0],
  [0, 0, 0],
];
const CAR_COLORS = ["red", "cyan"] as const;

/** A race track around the model, with a gear for each favourite. */
export default function F1Machine({
  progress,
  race,
}: {
  progress: RefObject<number>;
  /** Number of the race on show. A new one makes the machine work harder. */
  race: number;
}) {
  const shownRace = useRef(race);
  const effort = useRef(0);
  const point = useRef(new THREE.Vector3());

  const update = (rig: MachineRig, at: number, delta: number) => {
    const { turn } = rig;
    if (shownRace.current !== race) {
      shownRace.current = race;
      effort.current = 1;
    }
    effort.current = THREE.MathUtils.damp(effort.current, 0, 0.9, delta);

    const middle = (FEATURES.from + FEATURES.to) / 2;
    rig.pose(PART.coupling, [middle, 0.9, FEATURES.z], [0, Math.PI / 2, turn]);
    rig.pose(PART.wheel, [WHEEL.x, WHEEL.y, WHEEL.z], [0, 0, turn * 0.25]);
    // Neighbours turn against each other, and their teeth fit together.
    for (let i = 0; i < FAVOURITES; i++) {
      const way = i % 2 ? -1 : 1;
      const shift = i % 2 ? 0 : Math.PI / GEAR.teeth;
      rig.pose(
        PART.gears + i,
        [xOfChance(i), GEAR.y, GEAR.z],
        [0, 0, way * turn * 1.1 + shift],
      );
    }

    const isOn = within(at, LIGHTS_ON);
    PART.cars.forEach((part, index) => {
      // The second one is a little slower, so the distance keeps changing.
      const lap = turn * LAP_SPEED * (index ? 0.94 : 1) + (index ? 0.93 : 0);
      const share = lap - Math.floor(lap);
      TRACK.getPointAt(share, point.current);
      const { x, z } = point.current;
      TRACK.getTangentAt(share, point.current);
      const angle = Math.atan2(-point.current.z, point.current.x);
      rig.pose(part, [x, 0.04, z], [0, angle, 0]);
      rig.lightPlace(LIGHT.cars[index]).set(x, 0.55, z);
      rig.light(LIGHT.cars[index], CAR_COLORS[index], 1.5 * isOn);
    });

    rig.light(LIGHT.history, "red", 1.1 * within(at, HISTORY.range));
    rig.light(
      LIGHT.forest,
      "cyan",
      0.15 * within(at, FOREST.range) + 0.85 * within(at, FOREST.votes),
    );
    rig.light(LIGHT.chances, "brass", 0.75 * within(at, CHANCES.range));
    rig.light(LIGHT.podium, "cyan", 0.8 * within(at, PODIUM.range));
    return 0.4 + 0.9 * effort.current;
  };

  return (
    <Machine
      progress={progress}
      lightsOn={LIGHTS_ON}
      build={build}
      lights={LIGHTS}
      update={update}
    />
  );
}
