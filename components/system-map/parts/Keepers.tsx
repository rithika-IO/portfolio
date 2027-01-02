import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { loadFigures } from "@/components/figures/figureDots";
import { within, type Range } from "../timeline";
import {
  createDotGeometry,
  createDotUniforms,
  DOT_FRAGMENT,
  DOT_MATERIAL,
  DOT_VERTEX,
  updateDotUniforms,
  type Uniforms,
} from "./dotMaterial";
import { HALL } from "./hallDots";

/** The lowest point of the sculpture. See keeper in scripts/statues.py. */
const FOOT = -2.4;
/** Where they stand beside the rose window. Each place has one on both sides. */
const PLACES = [
  { z: -15, aside: 7.4, scale: 1.78 },
  { z: -9.5, aside: 9.5, scale: 1.72 },
] as const;
const SIDES = [-1, 1] as const;
/** How far they look towards the middle of the hall, in radians. */
const LOOK_IN = 0.3;

const vertexShader = /* glsl */ `
  ${DOT_VERTEX}
  attribute vec4 aPlace, aSkin, aMix;
  uniform float uTime, uLit, uOpen;

  const vec3 LAMP = vec3(0.0, 0.66, 0.56);
  const vec3 FLAME = vec3(1.0, 0.74, 0.4);
  const vec3 STONE = vec3(0.914, 0.882, 0.824);
  const vec3 RED = vec3(1.0, 0.294, 0.243);
  const vec3 CYAN = vec3(0.31, 0.89, 0.941);

  void main() {
    vec3 world = (modelMatrix * vec4(aPlace.xyz, 1.0)).xyz;
    vec3 normal = normalize(mat3(modelMatrix) * aSkin.xyz);
    float facing = dot(normal, normalize(cameraPosition - world));

    // Its lamp comes on when the light that runs through the hall gets here.
    float stands = modelMatrix[3].z;
    float away = (${HALL.front.toFixed(1)} - stands) / ${(HALL.front - HALL.back).toFixed(1)};
    float front = uLit * 1.25;
    float isOn = smoothstep(front, front - 0.14, away);
    isOn *= 0.9 + 0.1 * sin(uTime * 3.1 + stands + modelMatrix[3].x * 2.0);

    vec3 toLamp = LAMP - aPlace.xyz;
    float far = length(toLamp);
    float lamp = max(dot(aSkin.xyz, toLamp / far), 0.0) * aSkin.w / (far * far * 2.2 + 0.12);
    float edge = pow(clamp(1.0 - facing, 0.0, 1.0), 1.7) * aSkin.w;
    float side = (viewMatrix * vec4(normal, 0.0)).x;

    vec3 light = STONE * (0.05 + 0.2 * max(normal.y, 0.0)) * aSkin.w;
    light += FLAME * lamp * isOn * 0.55;
    light += (RED * max(-side, 0.0) + CYAN * max(side, 0.0)) * edge * (0.3 + 0.9 * isOn);
    light = mix(light, FLAME * (0.12 + 1.6 * isOn), aMix.w);

    // Dark places keep fewer dots, and not darker ones.
    float strength = max(light.r, max(light.g, light.b));
    float shown = smoothstep(aMix.x * 0.8, aMix.x * 0.8 + 0.16, strength * 1.6);
    shown *= smoothstep(0.0, 0.12, facing) * (1.0 - uOpen);
    place(world, 0.06, light / max(strength, 0.001), shown * clamp(0.35 + strength * 0.8, 0.0, 1.0));
  }
`;

interface KeepersProps {
  progress: RefObject<number>;
  /** When the lights of the hall come on. */
  range: Range;
}

/**
 * Stone giants that guard the first machine. They are made to be seen from the
 * floor, so they fade out when the camera rises and looks in from above.
 */
export default function Keepers({ progress, range }: KeepersProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: DOT_FRAGMENT,
        uniforms: {
          ...createDotUniforms(),
          uTime: { value: 0 },
          uLit: { value: 0 },
          uOpen: { value: 0 },
        },
        ...DOT_MATERIAL,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    const controller = new AbortController();
    let loaded: THREE.BufferGeometry | undefined;
    loadFigures("keeper", controller.signal)
      .then((attributes) => {
        if (controller.signal.aborted) return;
        loaded = createDotGeometry(attributes);
        setGeometry(loaded);
      })
      .catch((error: unknown) => {
        // The hall is complete without them.
        if (!controller.signal.aborted) console.warn(error);
      });
    return () => {
      controller.abort();
      loaded?.dispose();
    };
  }, []);

  useFrame(({ camera, scene, clock, gl }) => {
    const group = groupRef.current;
    if (!group) return;
    const open = THREE.MathUtils.smoothstep(camera.position.y, 4, 9);
    group.visible = open < 1;
    if (!group.visible) return;
    const [first] = group.children;
    if (!(first instanceof THREE.Points)) return;
    const stone: unknown = first.material;
    if (!(stone instanceof THREE.ShaderMaterial)) return;
    const uniforms: Uniforms = stone.uniforms;
    updateDotUniforms(uniforms, camera, scene, gl);
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uLit.value = within(progress.current, range);
    uniforms.uOpen.value = open;
  });

  if (!geometry) return null;
  return (
    <group ref={groupRef}>
      {PLACES.flatMap(({ z, aside, scale }) =>
        SIDES.map((side) => (
          <points
            key={`${z}${side}`}
            geometry={geometry}
            material={material}
            position={[HALL.middle + side * aside, -FOOT * scale, z]}
            rotation-y={-side * LOOK_IN}
            scale={scale}
            frustumCulled={false}
          />
        )),
      )}
    </group>
  );
}
