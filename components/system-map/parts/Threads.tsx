import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { NEURON_ANSWERS, NEURON_PIXELS } from "../scenes/axonData";
import { ANSWER_BARS, DIGIT, GLOBE } from "../scenes/axonLayout";
import { ANSWERS, SIDE } from "../scenes/axonNetwork";
import { within } from "../timeline";
import type { Uniforms } from "./dotMaterial";
import { COLORS } from "./kit";
import { neuronPosition } from "./NeuronGlobe";

const SEGMENTS = 14;

const vertexShader = /* glsl */ `
  attribute float along;
  attribute float strength;
  varying float vAlong;
  varying float vStrength;
  void main() {
    vAlong = along;
    vStrength = strength;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uShown;
  uniform float uForward;
  uniform float uBackward;
  uniform vec3 uSignal;
  uniform vec3 uLearning;
  varying float vAlong;
  varying float vStrength;

  /** A bright band around a point of the way. */
  float band(float at) {
    return smoothstep(0.09, 0.0, abs(vAlong - at));
  }

  void main() {
    float passed = step(vAlong, uForward);
    float light = 0.05 + passed * vStrength * 0.5;
    if (uForward > 0.0 && uForward < 1.0) {
      light += band(uForward) * (0.15 + vStrength);
    }
    float learning = uBackward > 0.0 && uBackward < 1.0
      ? band(1.0 - uBackward) + step(1.0 - uBackward, vAlong) * 0.18
      : 0.0;
    vec3 color = uSignal * light + uLearning * learning;
    gl_FragColor = vec4(color * uShown, 1.0);
  }
`;

/** Every thread is one curve, cut into segments for GL lines. */
function createThreads() {
  const positions: number[] = [];
  const along: number[] = [];
  const neuronOfVertex: number[] = [];

  const add = (
    neuron: number,
    from: THREE.Vector3,
    to: THREE.Vector3,
    lift: number,
    [start, end]: readonly [number, number],
  ) => {
    const middle = from.clone().lerp(to, 0.5);
    middle.y += lift;
    const points = new THREE.QuadraticBezierCurve3(from, middle, to).getPoints(
      SEGMENTS,
    );
    for (let i = 0; i < SEGMENTS; i++) {
      for (const end_ of [i, i + 1]) {
        positions.push(...points[end_].toArray());
        along.push(start + (end - start) * (end_ / SEGMENTS));
        neuronOfVertex.push(neuron);
      }
    }
  };

  const pitch = DIGIT.size / SIDE;
  NEURON_PIXELS.forEach((pixels, neuron) => {
    const position = neuronPosition(neuron);
    for (const pixel of pixels) {
      const start = new THREE.Vector3(
        DIGIT.x + ((pixel % SIDE) - (SIDE - 1) / 2) * pitch,
        0.1,
        DIGIT.z + (Math.floor(pixel / SIDE) - (SIDE - 1) / 2) * pitch,
      );
      add(neuron, start, position, 1.6, [0, 0.46]);
    }
    for (const answer of NEURON_ANSWERS[neuron]) {
      const end = new THREE.Vector3(
        ANSWER_BARS.x + (answer - (ANSWERS - 1) / 2) * ANSWER_BARS.spacing,
        0.1,
        ANSWER_BARS.z,
      );
      add(neuron, position, end, 0.8, [0.54, 1]);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("along", new THREE.Float32BufferAttribute(along, 1));
  geometry.setAttribute(
    "strength",
    new THREE.Float32BufferAttribute(new Float32Array(along.length), 1),
  );
  return { geometry, neuronOfVertex };
}

interface ThreadsProps {
  progress: RefObject<number>;
  forward: RefObject<number>;
  backward: RefObject<number>;
  neurons: ArrayLike<number>;
}

/** The strongest connections of each neuron. Drawing all 101,632 would be fog. */
export default function Threads({
  progress,
  forward,
  backward,
  neurons,
}: ThreadsProps) {
  const linesRef = useRef<
    THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>
  >(null);
  const { geometry, neuronOfVertex } = useMemo(() => createThreads(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(
    () => ({
      uShown: { value: 0 },
      uForward: { value: 0 },
      uBackward: { value: 0 },
      uSignal: { value: new THREE.Color(COLORS.cyan) },
      uLearning: { value: new THREE.Color(COLORS.red) },
    }),
    [],
  );

  // Threads of a neuron that responds strongly are brighter.
  useEffect(() => {
    const attribute = linesRef.current?.geometry.getAttribute("strength");
    if (!attribute) return;
    const highest = Math.max(...Array.from(neurons), 0.001);
    neuronOfVertex.forEach((neuron, vertex) =>
      attribute.setX(vertex, neurons[neuron] / highest),
    );
    attribute.needsUpdate = true;
  }, [neurons, neuronOfVertex]);

  useFrame(() => {
    const lines = linesRef.current;
    if (!lines) return;
    const shown = within(progress.current, GLOBE.range);
    lines.visible = shown > 0;
    const current: Uniforms = lines.material.uniforms;
    current.uShown.value = shown;
    current.uForward.value = forward.current;
    current.uBackward.value = backward.current;
  });

  return (
    <lineSegments
      ref={linesRef}
      geometry={geometry}
      visible={false}
      frustumCulled={false}
    >
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  );
}
