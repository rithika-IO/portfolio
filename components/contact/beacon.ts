import { createMetal } from "@/lib/dots/metal";
import { TURN } from "@/lib/dots/pen";

/** Parts of the transmitter. BEACON_SHADER uses the same numbers. */
const FRAME = 0;
const OUTER = 1;
const INNER = 2;
const CORE = 8;
const WAVE = 9;

/** Waves on their way at the same time. */
const WAVES = 4;
/** How far the waves get, in radii of the frame. */
export const WAVE_REACH = 2.5;
/** Where the line goes in and the cable comes out, from the middle. */
export const PORT = 1.26;

/**
 * The transmitter that hangs on the line: a frame, two rings that swing in it,
 * and a ball of light in the middle that sends out waves. Radius 1 is the
 * frame. See createMetal for the attributes of the metal.
 */
export function buildBeacon(share: number) {
  const metal = createMetal({ share, density: 0.62 });
  const { band, column, marks } = metal;
  const random = Math.random;

  band({ part: FRAME, inner: 0.87, outer: 1, depth: 0.15, teeth: 72, tooth: 0.028 });
  marks(FRAME, 120, 0.985, 0.05, 0.077);
  band({ part: OUTER, inner: 0.7, outer: 0.79, depth: 0.11 });
  marks(OUTER, 60, 0.78, 0.035, 0.057);
  band({ part: INNER, inner: 0.53, outer: 0.61, depth: 0.09 });
  for (const side of [-1, 1]) {
    const from = side > 0 ? 1 : -PORT;
    column(FRAME, [0, from, 0], 0.085, PORT - 1);
    column(FRAME, [0, side > 0 ? PORT - 0.07 : -PORT, 0], 0.14, 0.07, 1.3);
    column(FRAME, [0, side > 0 ? 0.99 : -1.04, 0], 0.17, 0.06, 1.2);
  }

  const { aPlace, aShade } = metal.finish();
  const places = Array.from(aPlace);
  const shades = Array.from(aShade);
  for (let i = 0; i < 7000 * share; i++) {
    const y = random() * 2 - 1;
    const angle = random() * TURN;
    const ring = Math.sqrt(1 - y * y);
    // Most of it is close to the middle.
    const radius = 0.33 * (0.35 + 0.65 * random() ** 0.6);
    places.push(Math.cos(angle) * ring * radius, y * radius, Math.sin(angle) * ring * radius, CORE);
    shades.push(random(), 0, 0, 1);
  }
  for (let wave = 0; wave < WAVES; wave++) {
    for (let i = 0; i < 1900 * share; i++) {
      const angle = random() * TURN;
      places.push(Math.cos(angle), Math.sin(angle), random(), WAVE);
      shades.push(wave / WAVES, random(), 0, 1);
    }
  }
  return { aPlace: new Float32Array(places), aShade: new Float32Array(shades) };
}

/** Runs on the graphics card for every dot. See renderer.ts. */
export const BEACON_SHADER = `
  attribute vec4 aPlace, aShade;
  uniform vec2 uSize, uView;
  uniform vec3 uColor;
  uniform float uScale, uTime, uWave, uPower, uPixelRatio, uDotSize;
  varying vec4 dot_;

  vec3 turnX(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
  }
  vec3 turnY(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  }
  vec3 move(vec3 p, float part) {
    if (part > 1.5) p = turnX(p, uTime * 0.55 + 0.6);
    if (part > 0.5) p = turnY(p, uTime * 0.38 + 0.9);
    return p;
  }
  /** The ports stay in place, so the frame only turns around its own axis. */
  vec3 pose(vec3 p) { return turnY(p, -0.5 + uView.x); }

  void main() {
    float part = aPlace.w;
    vec3 p = aPlace.xyz, color = uColor;
    float alpha, size = 1.3;
    if (part > 8.5) {
      float age = fract(uWave + aShade.x);
      float radius = 1.04 + age * ${(WAVE_REACH - 1.04).toFixed(2)};
      p = vec3(p.xy * (radius + (aShade.y - 0.5) * 0.045), 0.0);
      // Stronger to the sides, the way a real aerial sends.
      alpha = (1.0 - age) * (1.0 - age) * uPower * (0.25 + 0.75 * abs(aPlace.x)) * 0.9;
      size = 1.5;
    } else if (part > 7.5) {
      float beat = 1.0 + 0.1 * sin(uTime * 2.2 + aShade.x * 6.3) * (0.4 + uPower);
      p = turnY(p, uTime * 0.5) * beat;
      float middle = 1.0 - smoothstep(0.0, 0.33, length(p));
      color = mix(uColor, vec3(1.0, 0.97, 0.92), middle * 0.8 * uPower);
      alpha = (0.45 + 0.55 * uPower) * (0.35 + 0.65 * middle);
      size = 1.5;
    } else {
      vec3 facing = move(aShade.xyz, part);
      p = pose(move(p, part));
      facing = pose(facing);
      float isEdge = 1.0 - step(0.5, dot(facing, facing));
      float shows = mix(smoothstep(-0.02, 0.12, facing.z + p.z * 0.1), 1.0, isEdge);
      float lit = mix(0.2 + 0.85 * max(dot(facing, -normalize(p)), 0.0), 0.9, isEdge);
      color = mix(uColor, vec3(0.91, 0.88, 0.82), mix(0.6, 0.12, uPower) + 0.25 * isEdge);
      alpha = aShade.w * lit * shows * (0.68 + 0.3 * uPower) * mix(0.5, 1.0, smoothstep(-0.9, 0.5, p.z));
      size = 1.25;
    }
    float near = 1.0 / (1.0 - p.z * 0.2);
    vec2 place = uSize * 0.5 + p.xy * vec2(1.0, -1.0) * near * uScale;
    gl_Position = vec4(place / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    gl_PointSize = uPixelRatio * uDotSize * size * near;
    dot_ = vec4(color, clamp(alpha, 0.0, 1.0));
  }
`;
