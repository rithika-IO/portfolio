import type { RefObject } from "react";
import * as THREE from "three";
import type { Vector } from "@/lib/dots/metal";
import Machine from "../parts/Machine";
import { createMachineBuilder } from "../parts/machineBuilder";
import type { MachineRig } from "../parts/machineRig";
import { pulse, smooth, within } from "../timeline";
import { ANSWER_BARS, DIGIT, GLOBE, LIGHTS_ON, SLOPE } from "./axonLayout";
import { ANSWERS } from "./axonNetwork";

/** Parts that move in their own way. */
const PART = {
  fixed: 0,
  /** The large gear wheel in the floor around everything. */
  floorWheel: 1,
  /** The frame that the globe of neurons hangs in, and its two rings. */
  frame: 2,
  outerRing: 3,
  innerRing: 4,
  /** The gear behind the frame. */
  wheel: 5,
  /** The bridge that passes over the image and reads it. */
  scanner: 6,
  /** The wheel at the top of the slope. */
  winch: 7,
} as const;

const FLOOR_WHEEL = { x: 1.9, z: 0.2, radius: 11.1 };
/** How far the frame leans back, so it faces the camera. */
const FRAME_TILT = -0.68;
const WINCH = { x: SLOPE.left - 0.45, y: 4.55, z: SLOPE.z };

/** Space between the image and the frame around it, and how wide that is. */
const BED_GAP = 0.1;
const BED_WIDTH = 0.24;
/** z of the back and front end of the rails of the scanner. */
const SCAN = [
  DIGIT.z - DIGIT.size / 2 - 0.1,
  DIGIT.z + DIGIT.size / 2 + 0.05,
] as const;

function build() {
  const { band, box, column, marks, line, finish } = createMachineBuilder(0.14);
  const { fixed, floorWheel, frame, outerRing, innerRing, wheel, scanner, winch } =
    PART;

  // In the floor.
  band({
    part: floorWheel,
    inner: FLOOR_WHEEL.radius - 0.6,
    outer: FLOOR_WHEEL.radius,
    depth: 0.2,
    teeth: 150,
    tooth: 0.3,
    light: 1.1,
  });
  marks(floorWheel, 300, FLOOR_WHEEL.radius - 0.1, 0.4, 0.11, [1]);

  // Around the globe: a fixed frame, two rings that swing in it, and a gear.
  band({ part: frame, inner: 3.3, outer: 3.66, depth: 0.46 });
  marks(frame, 120, 3.6, 0.2, 0.24);
  band({ part: outerRing, inner: 2.98, outer: 3.18, depth: 0.26 });
  band({ part: innerRing, inner: 2.72, outer: 2.87, depth: 0.2 });
  band({
    part: wheel,
    inner: 3.45,
    outer: 3.78,
    depth: 0.18,
    z: -0.44,
    teeth: 84,
    tooth: 0.15,
    light: 1.1,
  });
  // The two supports that the frame rests on.
  for (const side of [-1, 1]) {
    const x = GLOBE.x + side * 4.12;
    column(fixed, [x, 0, GLOBE.z], 0.24, GLOBE.y + 0.5);
    column(fixed, [x, 0, GLOBE.z], 0.44, 0.3);
    column(fixed, [x, GLOBE.y - 0.32, GLOBE.z], 0.36, 0.64, 1.2);
  }

  // Around the image: a low frame, with the bridge of the scanner on top.
  const inside = DIGIT.size / 2 + BED_GAP;
  const outside = inside + BED_WIDTH;
  for (const side of [-1, 1]) {
    const near = side > 0 ? inside : -outside;
    box(
      fixed,
      [DIGIT.x + near, 0, DIGIT.z - outside],
      [BED_WIDTH, 0.5, outside * 2],
    );
    box(
      fixed,
      [DIGIT.x - outside, 0, DIGIT.z + near],
      [outside * 2, 0.22, BED_WIDTH],
    );
    column(scanner, [side * (inside + BED_WIDTH / 2), 0.5, 0], 0.13, 1.75);
  }
  box(scanner, [-outside, 2.1, -0.14], [outside * 2, 0.26, 0.28], 1.2);

  // Behind the answers: the pipes of an organ, highest in the middle.
  const pipes = ANSWERS * 2 + 1;
  const organZ = ANSWER_BARS.z - 1.05;
  for (let i = 0; i < pipes; i++) {
    const across = (i / (pipes - 1)) * 2 - 1;
    const height = 3.1 + 2.3 * (1 - Math.abs(across)) ** 0.8;
    const x = ANSWER_BARS.x + (across * ANSWER_BARS.spacing * ANSWERS) / 2;
    column(fixed, [x, 0, organZ], 0.15, height);
  }
  for (const side of [-1, 1]) {
    const x = ANSWER_BARS.x + side * 4.72;
    column(fixed, [x, 0, organZ], 0.26, 4.4);
    column(fixed, [x, 4.4, organZ], 0.36, 0.3, 1.2);
    column(fixed, [x, 0, organZ], 0.42, 0.3);
  }
  for (const z of [ANSWER_BARS.z - 0.62, ANSWER_BARS.z + 0.5]) {
    box(fixed, [ANSWER_BARS.x - 4.4, 0, z], [8.8, 0.16, 0.12]);
  }

  // At the top of the slope: two posts that carry a wheel.
  for (const side of [-1, 1]) {
    const z = SLOPE.z + side * (SLOPE.depth / 2 + 0.22);
    column(fixed, [WINCH.x, 0, z], 0.16, WINCH.y + 0.3);
    box(fixed, [SLOPE.left - 0.8, 0, z - 0.06], [SLOPE.width + 1.1, 0.16, 0.12]);
  }
  line(
    fixed,
    160,
    [WINCH.x, WINCH.y, WINCH.z - SLOPE.depth / 2 - 0.2],
    [WINCH.x, WINCH.y, WINCH.z + SLOPE.depth / 2 + 0.2],
  );
  band({
    part: winch,
    inner: 0.34,
    outer: 0.5,
    depth: 0.34,
    teeth: 18,
    tooth: 0.1,
    light: 1.2,
  });
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const end: Vector = [Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, 0.12];
    line(winch, 30, [0, 0, 0.12], end);
  }

  // Channels in the floor, along the way that the signal takes.
  const bedEdge = DIGIT.x + outside;
  for (const shift of [-0.3, 0.2]) {
    box(
      fixed,
      [bedEdge, 0, GLOBE.z + shift],
      [GLOBE.x - 4.56 - bedEdge, 0.14, 0.1],
    );
    box(
      fixed,
      [GLOBE.x + shift, 0, ANSWER_BARS.z + 1.6],
      [0.1, 0.14, 6.4],
    );
  }
  return finish();
}

/** Where light comes from: every part of the network, and the signal itself. */
const LIGHT = { image: 0, neurons: 1, answers: 2, slope: 3, signal: 4 } as const;
const LIGHTS: readonly Vector[] = [
  [DIGIT.x, 1.6, DIGIT.z],
  [GLOBE.x, GLOBE.y, GLOBE.z],
  [ANSWER_BARS.x, 2, ANSWER_BARS.z + 0.4],
  [SLOPE.left + 1.6, 2.6, SLOPE.z],
  [0, 0, 0],
];
const SIGNAL_WAY = new THREE.CatmullRomCurve3([
  new THREE.Vector3(DIGIT.x, 1.2, DIGIT.z),
  new THREE.Vector3(GLOBE.x, GLOBE.y, GLOBE.z),
  new THREE.Vector3(ANSWER_BARS.x, 1.6, ANSWER_BARS.z + 0.6),
]);

interface AxonMachineProps {
  progress: RefObject<number>;
  /** How far the signal is, 0..1. */
  forward: RefObject<number>;
  /** How far learning has run back, 0..1. */
  backward: RefObject<number>;
}

/** The machine that the network runs in. It is lit by the network alone. */
export default function AxonMachine({
  progress,
  forward,
  backward,
}: AxonMachineProps) {
  const update = (rig: MachineRig, at: number) => {
    const { turn } = rig;
    const sent = pulse(forward.current);
    const learned = pulse(backward.current);

    rig.lay(PART.floorWheel, [FLOOR_WHEEL.x, 0.06, FLOOR_WHEEL.z], turn * 0.12);
    rig.pose(PART.frame, [GLOBE.x, GLOBE.y, GLOBE.z], [FRAME_TILT, 0, 0]);
    rig.pose(PART.wheel, [0, 0, 0], [0, 0, -turn * 0.35], PART.frame);
    rig.pose(PART.outerRing, [0, 0, 0], [0, turn * 0.9 + 0.7, 0], PART.frame);
    rig.pose(PART.innerRing, [0, 0, 0], [turn * 1.3 + 1, 0, 0], PART.outerRing);
    // The bridge reads the image from top to bottom, and then goes back.
    const scan = pulse(within(at, [DIGIT.range[0], DIGIT.range[1] + 0.05]));
    const again = pulse(within(forward.current, [0, 0.5]));
    const read = smooth(Math.max(scan, again));
    rig.pose(PART.scanner, [DIGIT.x, 0, SCAN[0] + (SCAN[1] - SCAN[0]) * read]);
    rig.pose(
      PART.winch,
      [WINCH.x, WINCH.y, WINCH.z],
      [0, 0, -turn * 0.3 - within(at, SLOPE.roll) * 9],
    );

    const atNeurons = within(forward.current, [0.35, 0.55]);
    const atAnswers = within(forward.current, [0.85, 1]);
    rig.light(LIGHT.image, "bone", 0.55 * within(at, DIGIT.range));
    rig.light(LIGHT.neurons, "cyan", within(at, GLOBE.range) * (0.5 + 0.7 * atNeurons));
    rig.light(
      LIGHT.answers,
      "cyan",
      within(at, ANSWER_BARS.range) * (0.15 + 0.75 * atAnswers),
    );
    rig.light(LIGHT.slope, "red", 1.1 * within(at, SLOPE.range));
    const isLearning = learned > 0;
    rig.light(
      LIGHT.signal,
      isLearning ? "red" : "cyan",
      2.6 * (isLearning ? learned : sent),
    );
    SIGNAL_WAY.getPoint(
      isLearning ? 1 - backward.current : forward.current,
      rig.lightPlace(LIGHT.signal),
    );
    // While learning passes, the neurons light the metal in red as well.
    if (isLearning) rig.tint(LIGHT.neurons, "red", learned * 0.8);

    // The wheels run faster while a signal or learning passes through.
    return Math.max(sent, learned);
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
