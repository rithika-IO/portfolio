import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState, type RefObject } from "react";
import * as THREE from "three";
import type { Vector } from "@/lib/dots/metal";
import { smooth, within, type Range } from "../timeline";
import { DOT_FRAGMENT, DOT_MATERIAL, DOT_VERTEX } from "./dotMaterial";
import type { MachineModel } from "./machineBuilder";
import { MachineRig, MAX_LIGHTS, MAX_PARTS } from "./machineRig";

/** Shared by the metal and its dots: the pose of every part, and the lights. */
const MACHINE = /* glsl */ `
  uniform mat4 uParts[${MAX_PARTS}];
  uniform vec3 uLightPlaces[${MAX_LIGHTS}];
  uniform vec3 uLightColors[${MAX_LIGHTS}];
  uniform vec3 uRoom;
  uniform int uLightCount;

  /** Keeps the colour of strong light, where clipping would turn it white. */
  vec3 soften(vec3 light) {
    float most = max(max(light.r, light.g), max(light.b, 0.001));
    return light * (1.0 - exp(-most)) / most;
  }
`;

const dotVertexShader = /* glsl */ `
  ${DOT_VERTEX}
  ${MACHINE}
  attribute vec4 aPlace, aShade;

  void main() {
    mat4 pose = uParts[int(aPlace.w + 0.5)];
    vec3 local = (pose * vec4(aPlace.xyz, 1.0)).xyz;
    vec3 facing = mat3(pose) * aShade.xyz;
    vec3 world = (modelMatrix * vec4(local, 1.0)).xyz;
    float isEdge = 1.0 - step(0.5, dot(facing, facing));

    vec3 light = uRoom;
    for (int i = 0; i < uLightCount; i++) {
      vec3 to = uLightPlaces[i] - local;
      float away = dot(to, to);
      float hit = mix(max(dot(facing, to) / sqrt(away + 0.01), 0.0), 0.8, isEdge);
      light += uLightColors[i] * hit / (1.0 + away * 0.06);
    }
    float isAbove = step(-0.01, local.y);
    float alpha = aShade.w * isAbove * mix(0.34, 0.62, isEdge);
    place(world, 0.042, soften(light), alpha);
  }
`;

const metalVertexShader = /* glsl */ `
  ${MACHINE}
  attribute float part;
  varying vec3 vLocal, vFacing, vEye;
  varying float vDepth;

  void main() {
    mat4 pose = uParts[int(part + 0.5)];
    vLocal = (pose * vec4(position, 1.0)).xyz;
    vFacing = mat3(pose) * normal;
    vec4 world = modelMatrix * vec4(vLocal, 1.0);
    vEye = cameraPosition - world.xyz;
    vec4 view = viewMatrix * world;
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

/** Dark metal. It has hardly any colour and only shows the light it gets. */
const metalFragmentShader = /* glsl */ `
  ${MACHINE}
  uniform float uFogNear, uFogFar;
  uniform vec3 uVoid;
  varying vec3 vLocal, vFacing, vEye;
  varying float vDepth;

  void main() {
    if (vLocal.y < 0.0) discard;
    vec3 facing = normalize(vFacing);
    vec3 eye = normalize(vEye);
    vec3 light = uRoom * (0.25 + 0.5 * max(facing.y, 0.0));
    for (int i = 0; i < uLightCount; i++) {
      vec3 to = uLightPlaces[i] - vLocal;
      float away = dot(to, to);
      to /= sqrt(away + 0.01);
      float matte = max(dot(facing, to), 0.0) * 0.3;
      float shine = pow(max(dot(facing, normalize(to + eye)), 0.0), 26.0) * 0.55;
      light += uLightColors[i] * (matte + shine) / (1.0 + away * 0.06);
    }
    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(uVoid + soften(light), uVoid, fog), 1.0);
  }
`;

/**
 * Made here and not in JSX, because Fiber gives a material its own copy of the
 * uniforms, and the rig has to move both materials at once.
 */
function createMaterials(uniforms: MachineRig["uniforms"]) {
  return {
    metal: new THREE.ShaderMaterial({
      vertexShader: metalVertexShader,
      fragmentShader: metalFragmentShader,
      uniforms,
      // Pushed back a little, so the dots on the surface stay in front.
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
    dots: new THREE.ShaderMaterial({
      vertexShader: dotVertexShader,
      fragmentShader: DOT_FRAGMENT,
      uniforms,
      ...DOT_MATERIAL,
    }),
  };
}

interface MachineProps {
  progress: RefObject<number>;
  /** When the lights of the hall come on. */
  lightsOn: Range;
  /** Called once. */
  build: () => MachineModel;
  /** Places that light the metal. Called `lights[i]` in update. */
  lights: readonly Vector[];
  /**
   * Moves the parts and sets the lights, once per frame. Gives back how hard
   * the machine works, from 0 to 1.
   */
  update: (rig: MachineRig, at: number, delta: number) => number;
}

/** A dark machine around a scene. It is lit by what happens in the scene. */
export default function Machine({
  progress,
  lightsOn,
  build,
  lights,
  update,
}: MachineProps) {
  const [rig] = useState(() => new MachineRig(lights));
  const [material] = useState(() => createMaterials(rig.uniforms));
  useEffect(
    () => () => {
      material.metal.dispose();
      material.dots.dispose();
    },
    [material],
  );
  const { dots, solid } = useMemo(() => build(), [build]);
  useEffect(
    () => () => [dots, solid].forEach((geometry) => geometry.dispose()),
    [dots, solid],
  );

  useFrame(({ camera, scene, gl }, delta) => {
    const at = progress.current;
    const on = smooth(within(at, lightsOn));
    rig.begin(camera, scene, gl, delta, on);
    rig.work(update(rig, at, delta), delta);
  });

  return (
    <>
      <mesh geometry={solid} material={material.metal} />
      <points geometry={dots} material={material.dots} />
    </>
  );
}
