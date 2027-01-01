import { useRef, type RefObject } from "react";
import { MathUtils } from "three";
import type { Spot, Vector } from "@/lib/dots/metal";
import Machine from "../parts/Machine";
import { createMachineBuilder, FIXED } from "../parts/machineBuilder";
import type { MachineRig } from "../parts/machineRig";
import { within } from "../timeline";
import {
  API,
  BLOCKS,
  DONE,
  LIGHTS_ON,
  PIPES,
  RUNNING_FROM,
  TABLE,
  WORKERS,
  WORKER_SIZE,
} from "./jobEngineLayout";
import type { JobSimulation } from "./jobSimulation";

/** Parts that move in their own way. */
const PART = {
  /** One flywheel and one piston for each worker. */
  flywheels: [1, 2, 3],
  pistons: [4, 5, 6],
  /** The gate that new jobs come through. */
  gate: 7,
  /** The gears that drive the conveyor: a large one and a small one. */
  drive: 8,
  driven: 9,
  /** The wheels at the ends of the conveyor. */
  rollers: [10, 11, 12, 13],
} as const;

const DRIVE = { x: 6, z: 6.9, radius: 2.1, teeth: 54, tooth: 0.15 };
const DRIVEN_TEETH = 18;
const DRIVEN_RADIUS = (DRIVE.radius * DRIVEN_TEETH) / DRIVE.teeth;
/** Towards the back right, where the conveyor ends. */
const DRIVEN_ANGLE = -0.95;
const DRIVEN_DISTANCE = DRIVE.radius + DRIVEN_RADIUS + DRIVE.tooth * 0.8;

const PISTON = { x: 1.55, z: -1.75, up: 1.15 };
const ROLLER = { radius: 0.52, y: 0.6 };
const [API_BLOCK, TABLE_BLOCK, DONE_BLOCK] = BLOCKS;
const ROLLERS: readonly Vector[] = [TABLE_BLOCK, DONE_BLOCK].flatMap(
  ({ position: [x, z], size: [width, , depth] }) =>
    [-1, 1].map((side): Vector => [
      x + side * (width / 2 + 0.45),
      ROLLER.y,
      z + depth / 2 - 0.2,
    ]),
);

function build() {
  const builder = createMachineBuilder(0.16);
  const { band, channel, column, line, marks, pillar, strip, tray } = builder;

  const corners: readonly Spot[] = [
    [-6.7, 9.6], [-6.7, -11.6], [11.2, -11.6], [11.2, 9.6],
  ];
  strip(FIXED, corners, 0.34, 0.34, { closed: true });
  corners.forEach((corner) => pillar(corner, 0.3, 2.2));

  band({ part: PART.gate, inner: 1.75, outer: 2.05, depth: 0.3, teeth: 44, tooth: 0.13 });
  marks(PART.gate, 60, 2.01, 0.15, 0.155);
  for (const side of [-1, 1]) pillar([API.x + side * 2.4, API.z], 0.17, 1);
  tray([API.x, API.z], [2, 2]);

  for (const { position, size } of [TABLE_BLOCK, DONE_BLOCK]) {
    tray(position, [size[0], size[2]], { height: 0.34 });
  }
  for (const part of PART.rollers) {
    band({ part, inner: 0.2, outer: ROLLER.radius, depth: 0.3, teeth: 16, tooth: 0.1 });
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      line(part, 24, [0, 0, 0.15], [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0.15]);
    }
  }
  for (const [x, , z] of ROLLERS) column(FIXED, [x, 0, z - 0.3], 0.12, 0.95);

  WORKERS.forEach(({ x, z }, index) => {
    tray([x, z], [WORKER_SIZE[0], WORKER_SIZE[2]], { width: 0.14 });
    const part = PART.flywheels[index];
    band({ part, inner: 1.55, outer: 1.76, depth: 0.2, teeth: 36, tooth: 0.11, light: 1.2 });
    marks(part, 48, 1.74, 0.12, 0.105, [1]);
    column(FIXED, [x + PISTON.x, 0, z + PISTON.z], 0.34, 0.8);
    column(PART.pistons[index], [0, 0, 0], 0.2, 1.1, 1.2);
    column(PART.pistons[index], [0, 1.1, 0], 0.31, 0.16, 1.3);
  });

  band({
    part: PART.drive,
    inner: 1.5,
    outer: DRIVE.radius,
    depth: 0.24,
    teeth: DRIVE.teeth,
    tooth: DRIVE.tooth,
  });
  marks(PART.drive, 72, DRIVE.radius - 0.05, 0.2, 0.125, [1]);
  band({
    part: PART.driven,
    inner: 0.3,
    outer: DRIVEN_RADIUS,
    depth: 0.24,
    teeth: DRIVEN_TEETH,
    tooth: DRIVE.tooth,
  });

  PIPES.forEach(({ points }) => channel(points));
  return builder.finish();
}

const LIGHT = { api: 0, table: 1, workers: [2, 3, 4], done: 5 } as const;
const LIGHTS: readonly Vector[] = [
  [API.x, 1.5, API.z],
  [(TABLE.left + TABLE.right) / 2 + 1.4, 1.3, TABLE.z],
  ...WORKERS.map(({ x, z }): Vector => [x, 1.7, z]),
  [BLOCKS[2].position[0], 1, DONE.z],
];

/** An engine that runs on jobs. A worker that crashes stops its flywheel. */
export default function JobEngineMachine({
  progress,
  simulation,
}: {
  progress: RefObject<number>;
  simulation: JobSimulation;
}) {
  /** How fast each flywheel turns, and how far it has turned. */
  const speeds = useRef(WORKERS.map(() => 0));
  const angles = useRef(WORKERS.map(() => 0));

  const update = (rig: MachineRig, at: number, delta: number) => {
    const { turn } = rig;
    const isRunning = at >= RUNNING_FROM;

    rig.pose(PART.gate, [API.x, 0.9, API.z], [-0.75, 0, turn * 0.5]);
    rig.lay(PART.drive, [DRIVE.x, 0.13, DRIVE.z], turn * 0.5);
    rig.lay(
      PART.driven,
      [
        DRIVE.x + Math.cos(DRIVEN_ANGLE) * DRIVEN_DISTANCE,
        0.13,
        DRIVE.z + Math.sin(DRIVEN_ANGLE) * DRIVEN_DISTANCE,
      ],
      (-turn * 0.5 * DRIVE.teeth) / DRIVEN_TEETH,
    );
    PART.rollers.forEach((part, index) =>
      rig.pose(part, ROLLERS[index], [0, 0, -turn * 1.6]),
    );

    WORKERS.forEach(({ x, z, range }, index) => {
      const { isDown, job } = simulation.workers[index];
      const isBusy = isRunning && !isDown && job !== null;
      const wanted = isDown ? 0 : isBusy ? 3.2 : 0.4;
      speeds.current[index] = MathUtils.damp(
        speeds.current[index],
        wanted,
        isDown ? 2.2 : 4,
        delta,
      );
      angles.current[index] += Math.min(delta, 0.1) * speeds.current[index];
      const angle = angles.current[index];
      rig.lay(PART.flywheels[index], [x, 0.14, z], angle * 0.6);
      const lift = (0.5 - 0.5 * Math.cos(angle * 2.4)) * PISTON.up;
      rig.pose(PART.pistons[index], [x + PISTON.x, lift, z + PISTON.z]);

      const shown = within(at, range);
      if (isDown) {
        // The glow of a worker that is down comes and goes.
        const alarm = 0.7 + 0.5 * Math.sin(simulation.workers[index].downFor * 7);
        rig.light(LIGHT.workers[index], "red", alarm * shown);
      } else {
        rig.light(LIGHT.workers[index], "ember", (isBusy ? 1.15 : 0.45) * shown);
      }
    });

    rig.light(LIGHT.api, "cyan", within(at, API_BLOCK.range));
    rig.light(LIGHT.table, "brass", 0.7 * within(at, [RUNNING_FROM - 0.04, RUNNING_FROM]));
    rig.light(LIGHT.done, "cyan", 0.7 * within(at, [RUNNING_FROM, RUNNING_FROM + 0.05]));
    return isRunning ? 0.7 : 0.3;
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
