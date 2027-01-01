import { PALETTE } from "@/lib/theme";
import { GEAR_RATIO, PINION_MIDDLE } from "./instrument";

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
const BONE = glsl(PALETTE.bone);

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
    vec3 tone = mix(vec3(0.62, 0.44, 0.2), ${BONE}, smoothstep(0.08, 0.6, light));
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

/**
 * The machine around the atom. It has no colour of its own: the atom lights it,
 * so metal near the two lobes is red and metal near the ring is cyan.
 */
export const INSTRUMENT_SHADER = `
  ${SHARED}
  attribute vec4 aPlace, aShade;
  uniform vec2 uMiddle, uEye;
  uniform float uScale, uAlpha;

  /** The axis of the atom. ATOM_SHADER tilts it by 0.45, and y points down. */
  const vec3 AXIS = vec3(0.435, -0.9, 0.0);

  vec3 turnX(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
  }
  vec3 turnY(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  }
  vec3 turnZ(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
  }

  /**
   * Every ring also moves with the rings that it hangs in. The two large ones
   * swing instead of turning round, so they never all line up.
   */
  vec3 move(vec3 p, float part) {
    if (part > 3.5) return turnZ(p, uTime * 0.03);
    if (part > 2.5) p = turnY(p, 1.1 - uTime * 0.14);
    if (part > 1.5) p = turnX(p, 0.95 + 0.4 * sin(uTime * 0.13));
    if (part > 0.5) p = turnY(p, 1.15 + 0.35 * sin(uTime * 0.09 + 1.0));
    return p;
  }

  vec3 pose(vec3 p) {
    return turnX(turnY(p, -0.42 + uEye.x * 0.5), 0.2 - uEye.y * 0.5);
  }

  void main() {
    float part = aPlace.w;
    vec3 p = aPlace.xyz, facing = aShade.xyz;
    if (part > 4.5) {
      vec3 middle = vec3(${PINION_MIDDLE[0].toFixed(4)}, ${PINION_MIDDLE[1].toFixed(4)}, 0.0);
      float angle = -uTime * 0.03 * ${GEAR_RATIO.toFixed(4)};
      p = turnZ(p - middle, angle) + middle;
      facing = turnZ(facing, angle);
    } else {
      p = move(p, part);
      facing = move(facing, part);
    }
    p = pose(p);
    facing = pose(facing);

    float near = 1.0 / (1.0 - p.z * 0.24);
    gl_Position = toClip(uMiddle + p.xy * vec2(1.0, -1.0) * near * uScale);

    // Surfaces that face away are hidden, which makes the metal look solid.
    float isEdge = 1.0 - step(0.5, dot(facing, facing));
    float shows = mix(smoothstep(-0.02, 0.12, facing.z + p.z * 0.1), 1.0, isEdge);
    vec3 out_ = normalize(p);
    float light = mix(0.34 + 0.8 * max(dot(facing, -out_), 0.0), 0.95, isEdge);
    float front = mix(0.42, 1.0, smoothstep(-0.75, 0.45, p.z));

    float along = dot(out_, AXIS);
    vec3 color = mix(${CYAN}, ${RED}, smoothstep(0.2, 0.5, along * along));
    // The stand is far from the atom, so it fades into the dark.
    float fall = 1.0 - smoothstep(1.05, 1.75, length(p));
    // Edges are polished, so they reflect a little white light as well.
    color = mix(color, ${BONE}, 0.3 * isEdge);
    dot_ = vec4(color * 0.82, uAlpha * aShade.w * light * shows * front * fall);
    gl_PointSize = uPixelRatio * (0.95 + 0.45 * near) * clamp(uScale / 300.0, 0.75, 1.4);
  }
`;
