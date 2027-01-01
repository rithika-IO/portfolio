import * as THREE from "three";
import type { Vector } from "@/lib/dots/metal";
import { createDotUniforms, updateDotUniforms } from "./dotMaterial";
import { HALL, WINDOW } from "./hallDots";
import { COLORS, type BlockColor } from "./kit";

/** The same for every machine, so that all of them share one shader. */
export const MAX_PARTS = 16;
export const MAX_LIGHTS = 10;

/** Plain numbers, because these shaders skip the colour conversion of three.js. */
function toLight(hex: string) {
  const { r, g, b } = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  return new THREE.Vector3(r, g, b);
}

const LIGHT_COLORS: Record<BlockColor, THREE.Vector3> = {
  bone: toLight(COLORS.bone),
  steel: toLight(COLORS.steel),
  red: toLight(COLORS.red),
  cyan: toLight(COLORS.cyan),
  violet: toLight(COLORS.violet),
  brass: toLight(COLORS.brass),
  ember: toLight(COLORS.ember),
};

/** Moves the parts of one machine, and sets the lights that shine on it. */
export class MachineRig {
  readonly uniforms;
  /** Grows with time, faster while the machine works hard. Turns the wheels. */
  turn = 0;

  private speed = 0;
  private readonly object = new THREE.Object3D();
  private readonly windowLight: number;

  /** Lights are places. The window of the hall is added as the last one. */
  constructor(lights: readonly Vector[]) {
    const places = [...lights, [WINDOW.x, WINDOW.y, HALL.back] as const];
    if (places.length > MAX_LIGHTS) throw new Error("Too many lights");
    this.windowLight = lights.length;
    this.uniforms = {
      ...createDotUniforms(),
      uParts: {
        value: Array.from({ length: MAX_PARTS }, () => new THREE.Matrix4()),
      },
      uLightCount: { value: places.length },
      uLightPlaces: {
        value: Array.from(
          { length: MAX_LIGHTS },
          (_, i) => new THREE.Vector3(...(places[i] ?? [0, 0, 0])),
        ),
      },
      uLightColors: {
        value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()),
      },
      uRoom: { value: new THREE.Vector3() },
      uVoid: { value: toLight(COLORS.void) },
    };
  }

  /** Call once per frame, before the parts move. `on` is the light of the hall. */
  begin(
    camera: THREE.Camera,
    scene: THREE.Scene,
    gl: THREE.WebGLRenderer,
    delta: number,
    on: number,
  ) {
    updateDotUniforms(this.uniforms, camera, scene, gl);
    this.turn += Math.min(delta, 0.1) * this.speed;
    const { bone } = LIGHT_COLORS;
    this.uniforms.uRoom.value.copy(bone).multiplyScalar(0.05 + 0.08 * on);
    // So far away that it has to be this strong.
    this.light(this.windowLight, "bone", 5 * on);
  }

  /** How hard the machine works, from 0 to 1. The wheels follow slowly. */
  work(effort: number, delta: number) {
    this.speed = THREE.MathUtils.damp(this.speed, 0.12 + 0.75 * effort, 3, delta);
  }

  /** Places a part, or places it inside another part that was placed before. */
  pose(part: number, place: Vector, turned: Vector = [0, 0, 0], parent?: number) {
    const { object } = this;
    const parts = this.uniforms.uParts.value;
    object.position.set(...place);
    object.rotation.set(...turned);
    object.updateMatrix();
    parts[part].copy(object.matrix);
    if (parent !== undefined) parts[part].premultiply(parts[parent]);
  }

  /** Lays a ring flat on the floor, or above it. */
  lay(part: number, place: Vector, angle = 0) {
    this.pose(part, place, [-Math.PI / 2, 0, angle]);
  }

  light(index: number, color: BlockColor, strength: number) {
    this.uniforms.uLightColors.value[index]
      .copy(LIGHT_COLORS[color])
      .multiplyScalar(strength);
  }

  /** Blends a light that is already set with another colour. */
  tint(index: number, color: BlockColor, share: number) {
    this.uniforms.uLightColors.value[index].lerp(LIGHT_COLORS[color], share);
  }

  /** The place of a light, to read or to change. */
  lightPlace(index: number) {
    return this.uniforms.uLightPlaces.value[index];
  }
}
