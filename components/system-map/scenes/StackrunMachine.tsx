import { useRef, type RefObject } from "react";
import { MathUtils } from "three";
import type { Spot, Vector } from "@/lib/dots/metal";
import Machine from "../parts/Machine";
import { createMachineBuilder, FIXED } from "../parts/machineBuilder";
import type { MachineRig } from "../parts/machineRig";
import { overshoot, within } from "../timeline";
import {
  BLOCKS,
  LIGHTS_ON,
  PIPES,
  SERVICES,
  SERVICE_SIZE,
  TERMINAL,
  TERMINAL_LEAN,
} from "./stackrunLayout";
import type { StackSimulation } from "./stackSimulation";

/** Parts that move in their own way. */
const PART = {
  /** Three gears on the supervisor, one for each service. */
  gears: [1, 2, 3],
  /** The lifts that hold the services up. */
  lifts: [4, 5, 6],
  /** The frame around the terminal, and the two wheels at its top. */
  screen: 7,
  reels: [8, 9],
} as const;

const [CONFIG, SUPERVISOR] = BLOCKS;
const GEAR = { gap: 1.5, radius: 0.67, teeth: 20, tooth: 0.12 };
/** Distance from the middle of a service to the columns of its lift. */
const SHAFT = 1.1;
const SHAFT_HEIGHT = 3.3;
const REEL = { x: TERMINAL.width / 2 + 0.26, y: TERMINAL.height + 0.62 };

function build() {
  const builder = createMachineBuilder(0.16);
  const { band, box, channel, column, line, marks, pillar, strip, tray } = builder;

  // Eight sides around everything.
  const corners: readonly Spot[] = [
    [-4.6, 10.4], [-7.2, 7.8], [-7.2, -8.6], [-4, -11.8],
    [8.4, -11.8], [11.6, -8.6], [11.6, 7.8], [9, 10.4],
  ];
  strip(FIXED, corners, 0.36, 0.34, { closed: true });
  corners.forEach((corner) => pillar(corner, 0.24, 1.3));

  tray(CONFIG.position, [CONFIG.size[0], CONFIG.size[2]], { posts: 1 });
  tray(SUPERVISOR.position, [SUPERVISOR.size[0], SUPERVISOR.size[2]], {
    width: 0.24,
    height: 0.3,
    posts: 1.5,
  });
  PART.gears.forEach((part) => {
    band({
      part,
      inner: 0.34,
      outer: GEAR.radius,
      depth: 0.18,
      teeth: GEAR.teeth,
      tooth: GEAR.tooth,
      light: 1.2,
    });
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      line(part, 30, [0, 0, 0.09], [Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, 0.09]);
    }
  });

  SERVICES.forEach(({ x, z }, index) => {
    tray([x, z], [SERVICE_SIZE[0], SERVICE_SIZE[2]], { width: 0.14 });
    for (const sideX of [-1, 1]) {
      for (const sideZ of [-1, 1]) {
        const foot = [x + sideX * SHAFT, 0, z + sideZ * SHAFT] as const;
        column(FIXED, foot, 0.1, SHAFT_HEIGHT);
        column(FIXED, [foot[0], SHAFT_HEIGHT, foot[2]], 0.17, 0.14, 1.2);
      }
    }
    const part = PART.lifts[index];
    band({ part, inner: 1.38, outer: 1.68, depth: 0.18, teeth: 32, tooth: 0.11, light: 1.2 });
    marks(part, 48, 1.66, 0.14, 0.095, [1]);
  });

  // The frame leans back with the terminal, and two columns hold it up.
  const half = TERMINAL.width / 2;
  for (const side of [-1, 1]) {
    const x = side * (half + 0.24);
    box(PART.screen, [x - 0.17, 0, -0.1], [0.34, TERMINAL.height + 0.3, 0.5]);
  }
  box(PART.screen, [-half - 0.41, TERMINAL.height + 0.1, -0.1], [half * 2 + 0.82, 0.3, 0.5]);
  box(PART.screen, [-half - 0.41, -0.06, -0.1], [half * 2 + 0.82, 0.24, 0.5]);
  for (const part of PART.reels) {
    band({ part, inner: 0.26, outer: 0.62, depth: 0.24, teeth: 18, tooth: 0.11, light: 1.2 });
  }
  for (const side of [-1, 1]) pillar([TERMINAL.x + side * (half + 0.9), -10.4], 0.26, 3.4);

  const [toSupervisor, toApi, toWeb, toWorker, fromApi, fromWeb, fromWorker] =
    PIPES.map(({ points }) => points);
  for (const points of [toSupervisor, toApi, toWeb, toWorker, fromWeb]) channel(points);
  // These two join the one in the middle, so they end before its rails.
  for (const [points, end] of [
    [fromApi, TERMINAL.x - 0.3],
    [fromWorker, TERMINAL.x + 0.3],
  ] as const) {
    const [start, bend] = points;
    channel([start, bend, [end, bend[1], bend[2]]]);
  }
  return builder.finish();
}

const LIGHT = { config: 0, supervisor: 1, services: [2, 3, 4], terminal: 5 } as const;
const LIGHTS: readonly Vector[] = [
  [CONFIG.position[0], 1.2, CONFIG.position[1]],
  [SUPERVISOR.position[0], 1.7, SUPERVISOR.position[1]],
  ...SERVICES.map(({ x, z }): Vector => [x, 1.6, z]),
  [TERMINAL.x, 3.2, TERMINAL.z - 0.4],
];

/** A control room: one supervisor holds three lifts up. */
export default function StackrunMachine({
  progress,
  simulation,
}: {
  progress: RefObject<number>;
  simulation: StackSimulation;
}) {
  /** How high each lift is: 1 while its service runs, 0 when it is down. */
  const heights = useRef(SERVICES.map(() => 1));

  const update = (rig: MachineRig, at: number, delta: number) => {
    const { turn } = rig;
    const [x, z] = SUPERVISOR.position;
    const built = within(at, SUPERVISOR.range);
    PART.gears.forEach((part, index) => {
      // Under the floor, and so out of sight, until the supervisor is there.
      const y = built > 0 ? overshoot(built) * SUPERVISOR.size[1] + 0.1 : -1;
      const shift = index === 1 ? Math.PI / GEAR.teeth : 0;
      const way = index === 1 ? -1 : 1;
      rig.lay(part, [x + (index - 1) * GEAR.gap, y, z], way * turn + shift);
    });

    let isHurt = false;
    SERVICES.forEach(({ x: serviceX, z: serviceZ, range, color }, index) => {
      const isUp = simulation.services[index].state === "running";
      isHurt ||= !isUp;
      // Falls faster than it gets up, like the service inside it.
      heights.current[index] = MathUtils.damp(
        heights.current[index],
        isUp ? 1 : 0,
        isUp ? 7 : 16,
        delta,
      );
      const height = heights.current[index] * overshoot(within(at, range));
      rig.lay(
        PART.lifts[index],
        [serviceX, 0.18 + Math.max(height, 0) * SERVICE_SIZE[1], serviceZ],
        turn * 0.4,
      );
      const shown = within(at, range);
      if (isUp) rig.light(LIGHT.services[index], color, 1.05 * shown);
      else rig.light(LIGHT.services[index], "red", 1.2 * shown);
    });

    rig.pose(PART.screen, [TERMINAL.x, 0.06, TERMINAL.z], [TERMINAL_LEAN, 0, 0]);
    PART.reels.forEach((part, index) => {
      const side = index ? 1 : -1;
      rig.pose(part, [side * REEL.x, REEL.y, 0.5], [0, 0, -turn * 1.2], PART.screen);
    });

    rig.light(LIGHT.config, "bone", 0.55 * within(at, CONFIG.range));
    rig.light(LIGHT.supervisor, "ember", 1.05 * within(at, SUPERVISOR.range));
    rig.light(LIGHT.terminal, "bone", 0.5 * within(at, TERMINAL.range));
    return isHurt ? 1 : 0.35;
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
