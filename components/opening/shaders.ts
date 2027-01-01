import { PALETTE } from "@/lib/theme";

/**
 * Vertex shaders: small programs that the graphics card runs for every dot, to
 * decide where it is, how large it is and what colour it has. Positions come in
 * as pixels on the stage, and toClip() turns them into what WebGL expects.
 */

function glsl(hex: string) {
  const channel = (at: number) =>
    (parseInt(hex.slice(at, at + 2), 16) / 255).toFixed(3);
  return `vec3(${channel(1)}, ${channel(3)}, ${channel(5)})`;
}

const RED = glsl(PALETTE.red);
const CYAN = glsl(PALETTE.cyan);

const SHARED = `
  uniform vec2 uSize;
  uniform float uTime, uPixelRatio;
  varying vec4 dot_;

  vec4 toClip(vec2 p) {
    return vec4(p / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  }
`;

const ATOM = `
  attribute vec4 aCloud;

  /** Turns the atom slowly around a tilted axis. */
  vec3 spin(vec3 p, float angle) {
    float c = cos(angle), s = sin(angle);
    p.xz = mat2(c, -s, s, c) * p.xz;
    c = cos(0.45); s = sin(0.45);
    p.xy = mat2(c, -s, s, c) * p.xy;
    return p;
  }

  /** Red where the wave function is positive, cyan where it is negative. */
  vec3 phase(float isPositive) { return mix(${CYAN}, ${RED}, isPositive); }
`;

/** The hydrogen atom inside the "O", and behind About. */
export const ATOM_SHADER = `
  ${SHARED}
  ${ATOM}
  uniform vec2 uMiddle;
  uniform float uScale, uAlpha;

  void main() {
    vec3 p = spin(aCloud.xyz, uTime * 0.16);
    float near = 1.0 / (1.9 - p.z);
    gl_Position = toClip(uMiddle + p.xy * near * uScale);
    gl_PointSize = uPixelRatio * (1.1 + 1.7 * near);
    dot_ = vec4(phase(aCloud.w), uAlpha * clamp(near, 0.3, 1.4));
  }
`;

/** Every dot belongs to an atom first, and then finds its place in the photo. */
export const PORTRAIT_SHADER = `
  ${SHARED}
  ${ATOM}
  attribute vec4 aHome, aEdge;
  uniform vec2 uMouse, uMiddle;
  uniform vec4 uBox;
  uniform float uSpan, uSettle, uBurst, uDotSize;

  void main() {
    float light = aHome.z, chance = aHome.w;
    float settled = smoothstep(chance * 0.45, chance * 0.45 + 0.55, uSettle);

    vec3 p = spin(aCloud.xyz, uTime * 0.22);
    float near = 1.0 / (1.7 - p.z);
    vec2 cloud = uMiddle + p.xy * near * uSpan * 0.78;
    vec2 home = uBox.xy + aHome.xy * uBox.zw;

    // Dots drift a little, except where the visitor is looking.
    float look = 1.0 - smoothstep(40.0, 190.0, distance(home, uMouse));
    float angle = chance * 40.0 + uTime * (0.6 + chance);
    home += vec2(cos(angle), sin(angle * 1.3)) * (1.0 - look)
      * (0.5 + 1.1 * chance) * settled;

    vec2 place = mix(cloud, home, settled);
    vec2 path = home - cloud;
    place += vec2(-path.y, path.x) * sin(3.1416 * settled) * (chance - 0.5) * 0.35;
    place += normalize(place - uMiddle + 0.01) * uBurst * (120.0 + 900.0 * chance);
    gl_Position = toClip(place);

    // Red light from the left and cyan from the right, on the edges only.
    vec3 tone = mix(vec3(0.62, 0.44, 0.2), ${glsl(PALETTE.bone)}, smoothstep(0.08, 0.6, light));
    float side = aEdge.x * 2.0 - 1.0;
    float edge = smoothstep(0.12, 0.8, abs(side)) * 0.8;
    tone = mix(tone, (side > 0.0 ? ${RED} : ${CYAN}) * 1.1 + tone * 0.25, edge);
    light = max(light, edge);

    dot_ = vec4(
      mix(phase(aCloud.w), tone, smoothstep(0.55, 1.0, settled)),
      mix(0.42, 0.16 + 0.84 * light, settled)
    );
    gl_PointSize = uPixelRatio * uDotSize * mix(1.5 + near, 1.25 + 0.9 * light, settled);
  }
`;

export const CATHEDRAL_SHADER = `
  ${SHARED}
  attribute vec4 aPlace, aTone;
  uniform vec2 uMiddle, uEye;
  uniform float uSpan, uLit, uForward;

  void main() {
    float angle = aPlace.w * uTime, s = sin(angle), c = cos(angle);
    vec3 p = vec3(mat2(c, s, -s, c) * aPlace.xy, aPlace.z);
    float depth = p.z - uForward;
    vec2 screen = uMiddle + (p.xy - uEye) * vec2(1.0, -1.0) * 1.72 * uSpan / max(depth, 0.2);

    // Light spreads from the window. After that, a faint wave keeps passing.
    float away = length(vec3(p.xy, (14.0 - p.z) * 1.1));
    float front = uLit * 16.3;
    float isOn = smoothstep(front, front - 1.4, away);
    float wave = mod(uTime * 3.2, 26.0);
    float glow = exp(-pow((away - wave) * 1.1, 2.0)) * isOn * 1.1
      + exp(-pow((away - front) * 1.3, 2.0)) * step(uLit, 0.99) * 2.6;
    float flicker = 0.82 + 0.18 * sin(uTime * 3.0 + aPlace.x * 91.0 + aPlace.y * 57.0);
    float haze = mix(0.62, 1.0, smoothstep(4.0, 13.5, p.z));

    float alpha = clamp(aTone.a * (isOn * flicker * haze + glow * 0.8), 0.0, 1.0);
    dot_ = vec4(aTone.rgb * (1.0 + glow * 0.5), depth < 0.6 ? 0.0 : alpha);
    gl_Position = toClip(screen);
    gl_PointSize = uPixelRatio * clamp(13.0 / max(depth, 1.0), 0.95, 3.0)
      * clamp(uSpan / 860.0, 0.8, 1.3) * 1.15;
  }
`;
