import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { within, type Range } from "../timeline";
import {
  createDotUniforms,
  DOT_FRAGMENT,
  DOT_MATERIAL,
  DOT_VERTEX,
  updateDotUniforms,
  type Uniforms,
} from "./dotMaterial";
import { HALL, WINDOW } from "./hallDots";
import { useKit } from "./kit";

const vertexShader = /* glsl */ `
  ${DOT_VERTEX}
  attribute vec4 aPlace, aTone;
  uniform float uTime, uLit, uOpen;
  uniform vec2 uWindow;

  void main() {
    // Only the rings of the rose window turn.
    float angle = aPlace.w * uTime, s = sin(angle), c = cos(angle);
    vec2 turned = uWindow + mat2(c, s, -s, c) * (aPlace.xy - uWindow);
    vec3 local = vec3(mix(aPlace.xy, turned, step(0.001, abs(aPlace.w))), aPlace.z);

    // Light runs from the entrance to the back wall, and the window comes last.
    float away = (${HALL.front.toFixed(1)} - aPlace.z) / ${(HALL.front - HALL.back).toFixed(1)};
    float front = uLit * 1.25;
    float isOn = smoothstep(front, front - 0.14, away);
    float edge = exp(-pow((away - front) * 11.0, 2.0)) * step(uLit, 0.999) * step(0.001, uLit);
    float flicker = 0.84 + 0.16 * sin(uTime * 2.6 + aPlace.x * 9.1 + aPlace.z * 5.7 + aPlace.y * 31.0);

    // The roof opens when the camera looks in from above, like a model.
    float roof = smoothstep(${HALL.spring.toFixed(1)}, ${(HALL.spring + 1.2).toFixed(1)}, aPlace.y);
    float isBack = step(aPlace.z, ${(HALL.back + 0.5).toFixed(1)});
    float shown = 1.0 - roof * uOpen * (1.0 - isBack);

    float alpha = (0.13 + 0.87 * isOn * flicker + edge * 0.9) * shown * mix(0.8, 0.34, uOpen);
    place((modelMatrix * vec4(local, 1.0)).xyz, 0.06, aTone.rgb, aTone.a * alpha);
  }
`;

interface HallProps {
  progress: RefObject<number>;
  /** When the lights come on, from the entrance to the back wall. */
  range: Range;
}

/** A dark hall of pointed arches around the map, drawn as dots of light. */
export default function Hall({ progress, range }: HallProps) {
  const pointsRef =
    useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  /** How far the roof is open, 0..1. */
  const open = useRef(0);
  const { hall } = useKit().geometry;
  const uniforms = useMemo(
    () => ({
      ...createDotUniforms(),
      uTime: { value: 0 },
      uLit: { value: 0 },
      uOpen: { value: 0 },
      uWindow: { value: new THREE.Vector2(WINDOW.x, WINDOW.y) },
    }),
    [],
  );

  useFrame(({ camera, scene, clock, gl }) => {
    const current: Uniforms | undefined = pointsRef.current?.material.uniforms;
    if (!current) return;
    updateDotUniforms(current, camera, scene, gl);
    current.uTime.value = clock.elapsedTime;
    current.uLit.value = within(progress.current, range);
    open.current = THREE.MathUtils.smoothstep(camera.position.y, 4, 11);
    current.uOpen.value = open.current;
  });

  /**
   * Seen from above, the hall is only a background, and even less so from the
   * neighbouring scene. The dots are in mixed order, so drawing fewer of them
   * thins out everything evenly. All halls share these dots, so each one has to
   * say how many it wants right before it is drawn.
   */
  const thinOut = () => {
    const isHere = progress.current > -0.5 && progress.current < 1.5;
    const count = hall.getAttribute("aPlace").count;
    hall.setDrawRange(0, count * (isHere ? 1 - 0.4 * open.current : 0.35));
  };

  return (
    <points
      ref={pointsRef}
      geometry={hall}
      frustumCulled={false}
      onBeforeRender={thinOut}
    >
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={DOT_FRAGMENT}
        uniforms={uniforms}
        {...DOT_MATERIAL}
      />
    </points>
  );
}
