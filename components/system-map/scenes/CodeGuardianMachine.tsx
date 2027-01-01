import type { RefObject } from "react";
import type { Spot, Vector } from "@/lib/dots/metal";
import Machine from "../parts/Machine";
import { createMachineBuilder, FIXED } from "../parts/machineBuilder";
import type { MachineRig } from "../parts/machineRig";
import { pulse, within, type Range } from "../timeline";
import { BLOCKS, LIGHTS_ON, PIPES, PLATE } from "./codeGuardianLayout";

/** Parts that move in their own way. */
const PART = {
  /** The magazine around the queue. */
  queueWheel: 1,
  /** Rings that scan the two analysers from top to bottom. */
  scanners: [2, 3],
  /** The press that gives every finding the same shape. */
  press: 4,
  /** The wheel at the foot of the database, and the hoops that hold it. */
  storeWheel: 5,
  storeHoops: [6, 7, 8],
  /** Two rings around the AI, like the ones around an atom. */
  aiFrame: 9,
  aiRing: 10,
} as const;

const [REPOSITORY, QUEUE, WORKER, ESLINT, SEMGREP, FINDINGS, STORE, AI] = BLOCKS;
const HOOP_HEIGHTS = [0.45, 1.05, 1.65];

/** The rails that the whole line stands between. */
const LINE = { left: -5.6, right: 9.3, front: 8.6, back: -13.2 };

function build() {
  const builder = createMachineBuilder(0.17);
  const { band, box, channel, column, marks, pillar, strip, tray } = builder;
  const size = ({ size: [width, , depth] }: (typeof BLOCKS)[number]) =>
    [width, depth] as const;

  for (const x of [LINE.left, LINE.right]) {
    strip(FIXED, [[x, LINE.front], [x, LINE.back]], 0.3, 0.3);
    // Teeth along the rail, like the track of a large crane.
    for (let z = LINE.front - 0.3; z > LINE.back; z -= 0.62) {
      box(FIXED, [x - 0.32, 0, z], [0.64, 0.16, 0.26], 0.8);
    }
  }
  for (const z of [LINE.front, LINE.back]) {
    strip(FIXED, [[LINE.left, z], [LINE.right, z]], 0.3, 0.3);
    for (const x of [LINE.left, LINE.right]) pillar([x, z], 0.3, 2.2);
  }

  tray(REPOSITORY.position, size(REPOSITORY), { posts: 1.1 });
  tray(QUEUE.position, size(QUEUE));
  band({ part: PART.queueWheel, inner: 1.86, outer: 2.16, depth: 0.16, teeth: 42, tooth: 0.15 });
  marks(PART.queueWheel, 60, 2.12, 0.16, 0.085, [1]);

  tray(WORKER.position, size(WORKER), { width: 0.26, height: 0.36, posts: 1.5 });
  for (const part of PART.scanners) {
    band({ part, inner: 1.4, outer: 1.62, depth: 0.14, light: 1.2 });
    marks(part, 48, 1.6, 0.12, 0.075, [1]);
  }

  // The press: four posts, and a frame that moves up and down on them.
  tray(FINDINGS.position, size(FINDINGS), { posts: 2.3 });
  const [width, depth] = size(FINDINGS);
  const halfX = width / 2 + 0.19;
  const halfZ = depth / 2 + 0.19;
  const frame: readonly Spot[] = [
    [-halfX, -halfZ], [halfX, -halfZ], [halfX, halfZ], [-halfX, halfZ],
  ];
  strip(PART.press, frame, 0.3, 0.2, { closed: true, light: 1.2 });

  band({ part: PART.storeWheel, inner: 1.56, outer: 1.9, depth: 0.18, teeth: 40, tooth: 0.15 });
  marks(PART.storeWheel, 60, 1.86, 0.16, 0.095, [1]);
  for (const part of PART.storeHoops) {
    band({ part, inner: 1.26, outer: 1.4, depth: 0.14 });
  }
  const [storeX, storeZ] = STORE.position;
  for (let i = 0; i < 6; i++) {
    const angle = ((i + 0.5) * Math.PI) / 3;
    const foot: Vector = [storeX + Math.cos(angle) * 1.42, 0, storeZ + Math.sin(angle) * 1.42];
    column(FIXED, foot, 0.09, 2);
  }

  band({ part: PART.aiFrame, inner: 1.5, outer: 1.7, depth: 0.2 });
  marks(PART.aiFrame, 48, 1.68, 0.12, 0.105);
  band({ part: PART.aiRing, inner: 1.27, outer: 1.39, depth: 0.14 });
  const [aiX, aiZ] = AI.position;
  for (const side of [-1, 1]) pillar([aiX + side * 1.95, aiZ], 0.13, 0.8);

  const [toQueue, toWorker, fromEslint, fromSemgrep, toStore, toAi] = PIPES;
  channel(toQueue.points);
  channel(toWorker.points);
  // These two meet in the middle, so each one only has a rail outside.
  channel(fromEslint.points.slice(2), [-1]);
  channel(fromSemgrep.points.slice(2), [1]);
  channel(toStore.points);
  channel(toAi.points);
  return builder.finish();
}

/** Every block lights the metal around it, and the last light is the packet. */
const LIT = [REPOSITORY, QUEUE, ESLINT, SEMGREP, FINDINGS, STORE, AI];
const PACKET = LIT.length;
const LIGHTS: readonly Vector[] = [
  ...LIT.map(({ position: [x, z], size: [, height], base = 0 }): Vector => [
    x,
    base + height * 0.75,
    z,
  ]),
  [0, 0, 0],
];
/** The way of a finding: where it is at which point of the scroll. */
const WAY: readonly (readonly [at: number, x: number, z: number])[] = [
  [0.14, -3.2, 5],
  [0.3, 3.4, 5],
  [0.42, 0.8, -0.5],
  [0.53, 4.2, -0.5],
  [0.67, 2.5, -5.6],
  [0.8, 2.5, -10.5],
  [0.9, -2.6, -10.5],
];

/** An assembly line: code goes in at the front, and findings come out. */
export default function CodeGuardianMachine({
  progress,
}: {
  progress: RefObject<number>;
}) {
  const update = (rig: MachineRig, at: number) => {
    const { turn } = rig;
    const place = ([x, z]: Spot, y: number): Vector => [x, y, z];

    rig.lay(PART.queueWheel, place(QUEUE.position, 0.1), turn * 0.7);
    [ESLINT, SEMGREP].forEach(({ position, size: [, height] }, index) => {
      const wave = Math.sin(turn * 3.2 + index * 1.7) * 0.5 + 0.5;
      rig.lay(PART.scanners[index], place(position, PLATE + 0.55 + wave * (height - 0.35)));
    });
    // Stays up for a moment, comes down fast, and goes up again.
    const stroke = Math.max(Math.sin(turn * 4), 0) ** 3;
    rig.pose(PART.press, place(FINDINGS.position, 1.95 - stroke * 1.15));
    rig.lay(PART.storeWheel, place(STORE.position, 0.1), -turn * 0.6);
    HOOP_HEIGHTS.forEach((y, index) =>
      rig.lay(PART.storeHoops[index], place(STORE.position, y)),
    );
    rig.pose(PART.aiFrame, place(AI.position, 0.8), [-0.7, 0, 0]);
    rig.pose(PART.aiRing, [0, 0, 0], [0, turn * 1.4, 0], PART.aiFrame);

    LIT.forEach(({ color, range }, index) =>
      rig.light(index, color, (color === "bone" ? 0.6 : 0.95) * within(at, range)),
    );
    const next = Math.min(
      Math.max(WAY.findIndex(([when]) => when > at), 1),
      WAY.length - 1,
    );
    const [fromAt, fromX, fromZ] = WAY[next - 1];
    const [toAt, toX, toZ] = WAY[next];
    const way: Range = [fromAt, toAt];
    const t = at > toAt ? 1 : within(at, way);
    rig.lightPlace(PACKET).set(fromX + (toX - fromX) * t, 0.9, fromZ + (toZ - fromZ) * t);
    const moving = pulse(t);
    rig.light(PACKET, "red", 1.6 * moving);
    return 0.35 + 0.5 * moving;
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
