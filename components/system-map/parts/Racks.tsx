import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { within, type Range } from "../timeline";
import { COLORS, useKit } from "./kit";

const WIDTH = 1.9;
const HEIGHT = 4.6;
const DEPTH = 1.7;
const PITCH = 2.05;

/** Small lights per rack, as rows and columns. One strip on top is extra. */
const LIGHT_ROWS = 9;
const LIGHT_COLUMNS = 5;
const LIGHTS_PER_RACK = LIGHT_ROWS * LIGHT_COLUMNS + 1;

/** How often lights may change. Real racks flicker, they do not animate. */
const UPDATES_PER_SECOND = 8;
const STANDBY = 0.05;
/** Part of the switch-on spent on the side rows. The back wall gets the rest. */
const SIDE_SHARE = 0.5;

const LIGHT_COLORS = [
  COLORS.coral,
  COLORS.coral,
  COLORS.teal,
  COLORS.yellow,
  COLORS.green,
].map((color) => new THREE.Color(color));

/** Every bay has the same size, so all scenes share one set of positions. */
const ROOM = {
  /** x of the left and right rows. */
  left: -8.4,
  right: 11.6,
  /** z of the first rack in each row, nearest the entrance. */
  front: 9,
  /** z of the back wall. */
  back: -17.2,
};

interface RacksProps {
  progress: RefObject<number>;
  /** Racks switch on one after another, from the entrance to the back wall. */
  range: Range;
}

interface RackPlace {
  x: number;
  z: number;
  /** Rotation that turns the lights towards the middle of the room. */
  turn: number;
  /** When it switches on: 0 is first, 1 is last. */
  order: number;
}

interface Light {
  matrix: THREE.Matrix4;
  color: THREE.Color;
  /** Progress at which the light switches on. */
  onAt: number;
  /** 0 is steady. Higher values change more. */
  flicker: number;
}

/** Repeatable pseudo random number in 0..1, so every visit looks the same. */
function noise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function placeRacks() {
  const { left, right, front, back } = ROOM;
  const racks: RackPlace[] = [];
  const sideOrder = (z: number) => ((front - z) / (front - back)) * SIDE_SHARE;
  for (let z = front; z > back + DEPTH; z -= PITCH) {
    racks.push({ x: left, z, turn: Math.PI / 2, order: sideOrder(z) });
    racks.push({ x: right, z, turn: -Math.PI / 2, order: sideOrder(z) });
  }
  const columns = Math.floor((right - left - DEPTH) / PITCH);
  const start = (left + right) / 2 - ((columns - 1) * PITCH) / 2;
  for (let i = 0; i < columns; i++) {
    // Along the back wall, from the middle outwards.
    const middle = (columns - 1) / 2;
    const order = SIDE_SHARE + (1 - SIDE_SHARE) * (Math.abs(i - middle) / middle);
    racks.push({ x: start + i * PITCH, z: back, turn: 0, order });
  }
  return racks;
}

function createLights(racks: readonly RackPlace[], range: Range) {
  const lights: Light[] = [];
  const object = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);

  racks.forEach((rack) => {
    const rackOnAt = range[0] + (range[1] - range[0]) * rack.order;

    const add = (
      x: number,
      y: number,
      width: number,
      color: THREE.Color,
      delay: number,
      flicker: number,
    ) => {
      object.position
        .set(x, y, DEPTH / 2 + 0.02)
        .applyAxisAngle(up, rack.turn);
      object.position.x += rack.x;
      object.position.z += rack.z;
      object.rotation.set(0, rack.turn, 0);
      object.scale.set(width, 0.09, 0.02);
      object.updateMatrix();
      lights.push({
        matrix: object.matrix.clone(),
        color,
        onAt: rackOnAt + delay,
        flicker,
      });
    };

    add(0, HEIGHT - 0.2, WIDTH * 0.8, LIGHT_COLORS[0], 0, 0);
    for (let row = 0; row < LIGHT_ROWS; row++) {
      for (let column = 0; column < LIGHT_COLUMNS; column++) {
        const seed = lights.length;
        const isWide = column === LIGHT_COLUMNS - 1;
        add(
          isWide ? 0.61 : -0.65 + column * 0.24,
          0.4 + row * 0.43,
          isWide ? 0.34 : 0.11,
          LIGHT_COLORS[Math.floor(noise(seed + 0.5) * LIGHT_COLORS.length)],
          noise(seed) * 0.02,
          noise(seed + 0.25),
        );
      }
    }
  });
  return lights;
}

/** Server racks on three sides of the map, drawn in two draw calls. */
export default function Racks({ progress, range }: RacksProps) {
  const bodiesRef = useRef<THREE.InstancedMesh>(null);
  const lightsRef = useRef<THREE.InstancedMesh>(null);
  const lastUpdate = useRef({ tick: -1, progress: -1 });
  const { geometry } = useKit();

  const racks = useMemo(() => placeRacks(), []);
  const lights = useMemo(() => createLights(racks, range), [racks, range]);
  const color = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const bodies = bodiesRef.current;
    const lightMesh = lightsRef.current;
    if (!bodies || !lightMesh) return;

    const object = new THREE.Object3D();
    racks.forEach((rack, index) => {
      object.position.set(rack.x, 0, rack.z);
      object.rotation.set(0, rack.turn, 0);
      object.scale.set(WIDTH, HEIGHT, DEPTH);
      object.updateMatrix();
      bodies.setMatrixAt(index, object.matrix);
    });
    bodies.instanceMatrix.needsUpdate = true;

    lights.forEach((light, index) => {
      lightMesh.setMatrixAt(index, light.matrix);
      lightMesh.setColorAt(index, light.color);
    });
    lightMesh.instanceMatrix.needsUpdate = true;
    lastUpdate.current.tick = -1;
  }, [racks, lights]);

  useFrame(({ clock }) => {
    const mesh = lightsRef.current;
    if (!mesh?.instanceColor) return;

    const last = lastUpdate.current;
    const tick = Math.floor(clock.elapsedTime * UPDATES_PER_SECOND);
    const isSwitching =
      progress.current < range[1] + 0.1 && progress.current !== last.progress;
    if (tick === last.tick && !isSwitching) return;
    last.tick = tick;
    last.progress = progress.current;

    lights.forEach((light, index) => {
      const on = within(progress.current, [light.onAt, light.onAt + 0.008]);
      const isActive = light.flicker > 0.6;
      const level =
        light.flicker === 0
          ? 1
          : 0.35 + 0.8 * noise(index + (isActive ? tick * 0.37 : 0));
      color.copy(light.color).multiplyScalar(STANDBY + (level - STANDBY) * on);
      mesh.setColorAt(index, color);
    });
    mesh.instanceColor.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh
        ref={bodiesRef}
        args={[geometry.box, undefined, racks.length]}
        frustumCulled={false}
      >
        <meshLambertMaterial color={COLORS.rack} />
      </instancedMesh>
      <instancedMesh
        ref={lightsRef}
        args={[geometry.box, undefined, racks.length * LIGHTS_PER_RACK]}
        frustumCulled={false}
      >
        <meshBasicMaterial />
      </instancedMesh>
    </>
  );
}
