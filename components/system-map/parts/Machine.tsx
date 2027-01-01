import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  ANSWER_BARS,
  DIGIT,
  GLOBE,
  LIGHTS_ON,
  SLOPE,
} from "../scenes/axonLayout";
import {
  buildMachine,
  FLOOR_WHEEL,
  FRAME_TILT,
  PART,
  PARTS,
  SCAN,
  WINCH,
} from "../scenes/axonMachine";
import { smooth, within } from "../timeline";
import {
  createDotGeometry,
  createDotUniforms,
  DOT_FRAGMENT,
  DOT_MATERIAL,
  DOT_VERTEX,
  updateDotUniforms,
} from "./dotMaterial";
import { HALL, WINDOW } from "./hallDots";
import { COLORS } from "./kit";

/**
 * Where light comes from: every part of the network, the signal itself, and the
 * window in the back wall.
 */
const LIGHTS = { image: 0, neurons: 1, answers: 2, slope: 3, signal: 4, window: 5 } as const;
const LIGHT_COUNT = Object.keys(LIGHTS).length;

/** Shared by the metal and its dots: the pose of every part, and the lights. */
const MACHINE = /* glsl */ `
  uniform mat4 uParts[${PARTS}];
  uniform vec3 uLightPlaces[${LIGHT_COUNT}];
  uniform vec3 uLightColors[${LIGHT_COUNT}];
  uniform vec3 uRoom;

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
    for (int i = 0; i < ${LIGHT_COUNT}; i++) {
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
    for (int i = 0; i < ${LIGHT_COUNT}; i++) {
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

interface MachineProps {
  progress: RefObject<number>;
  /** How far the signal is, 0..1. */
  forward: RefObject<number>;
  /** How far learning has run back, 0..1. */
  backward: RefObject<number>;
}

const SIGNAL_WAY = new THREE.CatmullRomCurve3([
  new THREE.Vector3(DIGIT.x, 1.2, DIGIT.z),
  new THREE.Vector3(GLOBE.x, GLOBE.y, GLOBE.z),
  new THREE.Vector3(ANSWER_BARS.x, 1.6, ANSWER_BARS.z + 0.6),
]);

/** Plain numbers, because these shaders skip the colour conversion of three.js. */
function toLight(hex: string) {
  const { r, g, b } = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  return new THREE.Vector3(r, g, b);
}

/** 1 halfway through, and 0 at both ends. */
function pulse(t: number) {
  return Math.sin(Math.min(Math.max(t, 0), 1) * Math.PI);
}

/** The machine that the network runs in. It is lit by the network alone. */
export default function Machine({ progress, forward, backward }: MachineProps) {
  const pointsRef =
    useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  const turned = useRef(0);
  const speed = useRef(0);

  const { dots, solid } = useMemo(() => {
    const machine = buildMachine();
    return { dots: createDotGeometry(machine.dots), solid: machine.solid };
  }, []);
  useEffect(
    () => () => [dots, solid].forEach((geometry) => geometry.dispose()),
    [dots, solid],
  );
  const uniforms = useMemo(
    () => ({
      ...createDotUniforms(),
      uParts: {
        value: Array.from({ length: PARTS }, () => new THREE.Matrix4()),
      },
      uLightPlaces: {
        value: [
          new THREE.Vector3(DIGIT.x, 1.6, DIGIT.z),
          new THREE.Vector3(GLOBE.x, GLOBE.y, GLOBE.z),
          new THREE.Vector3(ANSWER_BARS.x, 2, ANSWER_BARS.z + 0.4),
          new THREE.Vector3(SLOPE.left + 1.6, 2.6, SLOPE.z),
          new THREE.Vector3(),
          new THREE.Vector3(WINDOW.x, WINDOW.y, HALL.back),
        ],
      },
      uLightColors: {
        value: Array.from({ length: LIGHT_COUNT }, () => new THREE.Vector3()),
      },
      uRoom: { value: new THREE.Vector3() },
      uVoid: { value: toLight(COLORS.void) },
    }),
    [],
  );
  const tools = useMemo(
    () => ({
      object: new THREE.Object3D(),
      bone: toLight(COLORS.bone),
      cyan: toLight(COLORS.cyan),
      red: toLight(COLORS.red),
    }),
    [],
  );

  useFrame(({ camera, scene, gl }, delta) => {
    const current = pointsRef.current?.material.uniforms;
    if (!current) return;
    updateDotUniforms(current, camera, scene, gl.domElement.height);

    const { object, bone, cyan, red } = tools;
    const at = progress.current;
    const sent = pulse(forward.current);
    const learned = pulse(backward.current);

    // The wheels run faster while a signal or learning passes through.
    const wanted = 0.12 + 0.75 * Math.max(sent, learned);
    speed.current = THREE.MathUtils.damp(speed.current, wanted, 3, delta);
    turned.current += Math.min(delta, 0.1) * speed.current;
    const turn = turned.current;

    const parts: THREE.Matrix4[] = current.uParts.value;
    const pose = (part: number, parent?: number) => {
      object.updateMatrix();
      parts[part].copy(object.matrix);
      if (parent !== undefined) parts[part].premultiply(parts[parent]);
    };
    object.scale.setScalar(1);
    object.position.set(FLOOR_WHEEL.x, 0.06, FLOOR_WHEEL.z);
    object.rotation.set(-Math.PI / 2, 0, turn * 0.12);
    pose(PART.floorWheel);
    object.position.set(GLOBE.x, GLOBE.y, GLOBE.z);
    object.rotation.set(FRAME_TILT, 0, 0);
    pose(PART.frame);
    object.position.set(0, 0, 0);
    object.rotation.set(0, 0, -turn * 0.35);
    pose(PART.wheel, PART.frame);
    object.rotation.set(0, turn * 0.9 + 0.7, 0);
    pose(PART.outerRing, PART.frame);
    object.rotation.set(turn * 1.3 + 1, 0, 0);
    pose(PART.innerRing, PART.outerRing);
    // The bridge reads the image from top to bottom, and then goes back.
    const scan = pulse(within(at, [DIGIT.range[0], DIGIT.range[1] + 0.05]));
    const again = pulse(within(forward.current, [0, 0.5]));
    const read = smooth(Math.max(scan, again));
    object.position.set(DIGIT.x, 0, SCAN[0] + (SCAN[1] - SCAN[0]) * read);
    object.rotation.set(0, 0, 0);
    pose(PART.scanner);
    object.position.set(WINCH.x, WINCH.y, WINCH.z);
    object.rotation.set(0, 0, -turn * 0.3 - within(at, SLOPE.roll) * 9);
    pose(PART.winch);

    const on = smooth(within(at, LIGHTS_ON));
    current.uRoom.value.copy(bone).multiplyScalar(0.05 + 0.08 * on);
    const colors: THREE.Vector3[] = current.uLightColors.value;
    colors[LIGHTS.image]
      .copy(bone)
      .multiplyScalar(0.55 * within(at, DIGIT.range));
    colors[LIGHTS.neurons]
      .copy(cyan)
      .multiplyScalar(
        within(at, GLOBE.range) * (0.5 + 0.7 * within(forward.current, [0.35, 0.55])),
      );
    colors[LIGHTS.answers]
      .copy(cyan)
      .multiplyScalar(
        within(at, ANSWER_BARS.range) * (0.15 + 0.75 * within(forward.current, [0.85, 1])),
      );
    colors[LIGHTS.slope].copy(red).multiplyScalar(1.1 * within(at, SLOPE.range));
    // So far away that it has to be this strong.
    colors[LIGHTS.window].copy(bone).multiplyScalar(5 * on);
    const isLearning = learned > 0;
    colors[LIGHTS.signal]
      .copy(isLearning ? red : cyan)
      .multiplyScalar(2.6 * (isLearning ? learned : sent));
    SIGNAL_WAY.getPoint(
      isLearning ? 1 - backward.current : forward.current,
      current.uLightPlaces.value[LIGHTS.signal],
    );
    // While learning passes, the neurons light the metal in red as well.
    if (isLearning) colors[LIGHTS.neurons].lerp(red, learned * 0.8);
  });

  return (
    <>
      <mesh geometry={solid} frustumCulled={false}>
        <shaderMaterial
          vertexShader={metalVertexShader}
          fragmentShader={metalFragmentShader}
          uniforms={uniforms}
          // Pushed back a little, so the dots on the surface stay in front.
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>
      <points ref={pointsRef} geometry={dots} frustumCulled={false}>
        <shaderMaterial
          vertexShader={dotVertexShader}
          fragmentShader={DOT_FRAGMENT}
          uniforms={uniforms}
          {...DOT_MATERIAL}
        />
      </points>
    </>
  );
}
