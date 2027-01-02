import * as THREE from "three";

/**
 * Settings that every cloud of dots in the map shares. The dots add up like
 * light, and hide behind solid things without hiding each other.
 */
export const DOT_MATERIAL = {
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
} as const;

export const DOT_FRAGMENT = /* glsl */ `
  varying vec4 vDot;
  void main() {
    float away = length(gl_PointCoord - 0.5);
    float alpha = vDot.a * smoothstep(0.5, 0.22, away);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(vDot.rgb * alpha, 1.0);
  }
`;

/**
 * Shared by the vertex shaders: the size of a dot in pixels, and how much of it
 * is left after the fog.
 */
export const DOT_VERTEX = /* glsl */ `
  uniform float uPixels, uSmallest, uFogNear, uFogFar;
  varying vec4 vDot;

  /** Size is in floor units. Small dots keep one pixel and get darker. */
  void place(vec3 world, float size, vec3 color, float alpha) {
    vec4 view = viewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * view;
    float pixels = size * uPixels / max(-view.z, 0.5);
    gl_PointSize = clamp(pixels, max(uSmallest, 1.0), 5.0);
    float fog = 1.0 - smoothstep(uFogNear, uFogFar, -view.z);
    // Dots right in front of the camera would be large blurry spots.
    float close = smoothstep(1.5, 5.0, -view.z);
    float small = clamp(pixels / uSmallest, 0.35, 1.0);
    vDot = vec4(color, alpha * fog * close * small);
  }
`;

export function createDotUniforms() {
  return {
    uPixels: { value: 1 },
    uSmallest: { value: 1 },
    uFogNear: { value: 50 },
    uFogFar: { value: 100 },
  };
}

/**
 * The uniforms of a material, to be set but not trusted. three.js types their
 * values as `any`, which would switch off every check on what is done with them.
 */
export type Uniforms = Record<string, { value: unknown }>;

/** The size of the dots on this screen, and the fog. Call once per frame. */
export function updateDotUniforms(
  uniforms: Uniforms,
  camera: THREE.Camera,
  scene: THREE.Scene,
  gl: THREE.WebGLRenderer,
) {
  // Pixels that one floor unit covers at a distance of one unit.
  // The middle entry of the projection matrix is 1 / tan(half the view angle).
  uniforms.uPixels.value = (gl.domElement.height / 2) * camera.projectionMatrix.elements[5];
  // A less sharp picture has larger pixels, so its dots can have fewer of them.
  uniforms.uSmallest.value = 1.5 * Math.min(gl.getPixelRatio(), 1);
  if (scene.fog instanceof THREE.Fog) {
    uniforms.uFogNear.value = scene.fog.near;
    uniforms.uFogFar.value = scene.fog.far;
  }
}

/** A geometry from attributes with four numbers per dot. */
export function createDotGeometry(attributes: Record<string, Float32Array>) {
  const geometry = new THREE.BufferGeometry();
  for (const [name, values] of Object.entries(attributes)) {
    geometry.setAttribute(name, new THREE.BufferAttribute(values, 4));
  }
  // three.js counts the dots by this name.
  geometry.setAttribute("position", geometry.getAttribute("aPlace"));
  return geometry;
}
