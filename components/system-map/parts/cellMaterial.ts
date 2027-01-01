import * as THREE from "three";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vSide;
  varying float vHeight;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vSide = normal;
    // The shared shapes are one unit high and stand on the floor.
    vHeight = position.y;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime, uRound;
  varying vec2 vUv;
  varying vec3 vSide;
  varying float vHeight;
  #include <fog_pars_fragment>

  void main() {
    float isTop = step(0.5, vSide.y);
    vec2 toEdge = min(vUv, 1.0 - vUv);
    // A cylinder has no edges on its side, and a round one on its top.
    float side = mix(min(toEdge.x, toEdge.y), toEdge.y, uRound);
    float top = mix(min(toEdge.x, toEdge.y), 0.5 - length(vUv - 0.5), uRound);
    float edge = exp(-9.0 * mix(side, top, isTop));

    // Light rises through it slowly, like something that is running.
    float wave = fract(vHeight * 0.7 - uTime * 0.16);
    float rising = smoothstep(0.35, 0.7, wave) * (1.0 - smoothstep(0.7, 1.0, wave))
      * (1.0 - isTop) * 0.14;
    float turnedAway = 0.82 + 0.18 * abs(vSide.z);
    float light = mix(0.16 + 0.24 * vHeight, 0.42, isTop) * turnedAway;
    gl_FragColor = vec4(uColor * (light + rising + edge * 0.62), 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/**
 * Something that runs inside a machine: dark glass that is filled with light,
 * brightest along its edges. Time is shared, so one update moves all of them.
 */
export function createCellMaterial(
  color: string,
  shape: "box" | "cylinder",
  time: THREE.IUniform<number>,
) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uColor: { value: new THREE.Color(color) },
      uRound: { value: shape === "cylinder" ? 1 : 0 },
    },
    // Pushed back a little, so the outlines stay crisp.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  material.uniforms.uTime = time;
  return material;
}
