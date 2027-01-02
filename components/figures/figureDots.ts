/** The files in public/statues, made by scripts/statues.py. */
export type FigureSet = "gallery" | "keeper" | "hand" | "listener" | "last";

const BYTES = 10;
/** Places in a file run from -RANGE to RANGE. Same as in the script. */
const RANGE = 2.5;
/** Added to the part number of a dot that gives light itself. */
const GLOW = 128;

/** Reads the dots of a set as attributes for the shader below. */
export async function loadFigures(
  set: FigureSet,
  signal: AbortSignal,
): Promise<Record<string, Float32Array>> {
  const response = await fetch(`/statues/${set}.bin`, { signal });
  if (!response.ok) throw new Error(`Figures: ${response.status}`);
  const bytes = new DataView(await response.arrayBuffer());
  const count = Math.floor(bytes.byteLength / BYTES);

  const place = new Float32Array(count * 4);
  const skin = new Float32Array(count * 4);
  const mix = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const at = i * BYTES;
    const to = i * 4;
    for (let axis = 0; axis < 3; axis++) {
      const value = bytes.getUint16(at + axis * 2, true) / 65535;
      place[to + axis] = (value * 2 - 1) * RANGE;
    }
    const tag = bytes.getUint8(at + 9);
    place[to + 3] = tag % GLOW;

    // The direction of the surface was folded into two numbers.
    let x = (bytes.getUint8(at + 6) / 255) * 2 - 1;
    let y = (bytes.getUint8(at + 7) / 255) * 2 - 1;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) {
      const folded = x;
      x = (1 - Math.abs(y)) * Math.sign(x || 1);
      y = (1 - Math.abs(folded)) * Math.sign(y || 1);
    }
    const length = Math.hypot(x, y, z) || 1;
    skin[to] = x / length;
    skin[to + 1] = y / length;
    skin[to + 2] = z / length;
    skin[to + 3] = bytes.getUint8(at + 8) / 255;

    mix[to] = Math.random();
    mix[to + 1] = Math.random();
    mix[to + 2] = Math.random();
    mix[to + 3] = tag >= GLOW ? 1 : 0;
  }
  return { aPlace: place, aSkin: skin, aMix: mix };
}

/**
 * Lights the figures like the portrait: bone from above, a red edge on the left
 * and a cyan one on the right. Dark places keep fewer dots, and not darker ones.
 */
export const FIGURE_SHADER = `
  attribute vec4 aPlace;
  attribute vec4 aSkin;
  attribute vec4 aMix;
  uniform vec2 uSize;
  /** Place of the first figure in pixels, and the steps to the next ones. */
  uniform vec4 uGrid;
  /** Figures in a row, or 0 when the part numbers are not separate figures. */
  uniform float uColumns;
  uniform float uScale;
  uniform vec2 uTurn;
  uniform float uTime;
  /** How far down the figures have arrived, and how long that takes. */
  uniform vec2 uArrival;
  uniform float uPixelRatio;
  uniform float uDotSize;
  /** The part or figure that gets attention, and how much. */
  uniform vec2 uFocus;
  uniform vec3 uFocusColor;
  /** A lamp in front of the figure: its colour, and its place. */
  uniform vec3 uLamp;
  uniform vec3 uLampAt;
  /** 1 when the only light comes from behind the figure. */
  uniform float uBacklit;
  varying vec4 dot_;

  const vec3 BONE = vec3(0.914, 0.882, 0.824);
  const vec3 RED = vec3(1.0, 0.294, 0.243);
  const vec3 CYAN = vec3(0.31, 0.89, 0.941);
  const vec3 STAR = vec3(1.0, 0.86, 0.6);
  const vec3 KEY = vec3(-0.532, 0.726, 0.435);

  vec3 turned(vec3 v, vec2 angle) {
    float c = cos(angle.x), s = sin(angle.x);
    v = vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x);
    c = cos(angle.y); s = sin(angle.y);
    return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
  }

  void main() {
    float part = aPlace.w;
    float isGrid = step(0.5, uColumns);
    float column = mod(part, max(uColumns, 1.0)) * isGrid;
    float row = floor(part / max(uColumns, 1.0) + 0.001) * isGrid;
    vec2 middle = uGrid.xy + vec2(column, row) * uGrid.zw;
    float focus = uFocus.y * (1.0 - step(0.5, abs(part - uFocus.x)));

    vec2 angle = uTurn;
    angle.x += 0.13 * sin(uTime * 0.35 + part * 1.9 * isGrid);
    vec3 p = turned(aPlace.xyz, angle);
    vec3 n = turned(aSkin.xyz, angle);

    float open = pow(aSkin.w, 1.6);
    float edge = pow(clamp(1.0 - n.z, 0.0, 1.0), 1.6) * 2.3 * aSkin.w;
    vec3 light = BONE * pow(max(dot(n, KEY), 0.0), 1.3) * open * 1.3;
    light *= 1.0 - uBacklit;
    light += RED * edge * max(-n.x, 0.0) + CYAN * edge * max(n.x, 0.0);
    // The warm middle of the galaxy shines over the top of it.
    light += STAR * uBacklit * 0.7 * pow(edge, 1.4) * clamp(n.y + 0.45, 0.0, 1.0);
    vec3 toLamp = uLampAt - aPlace.xyz;
    float far = length(toLamp);
    light += uLamp * max(dot(aSkin.xyz, toLamp / far), 0.0) * aSkin.w / (far * far * 1.5 + 0.25);
    light *= 1.0 + focus * 0.45 * isGrid;
    light += uFocusColor * focus * (1.0 - isGrid) * (0.35 + 0.9 * aSkin.w);
    light = mix(light, STAR * (1.25 + 0.15 * sin(uTime * 2.0 + aMix.y * 6.3)), aMix.w);

    float strength = max(light.r, max(light.g, light.b));
    float shown = smoothstep(aMix.x * 0.8, aMix.x * 0.8 + 0.16, strength * 1.55);
    // The side that looks away is never drawn.
    shown *= smoothstep(0.0, 0.12, n.z);

    // Every dot comes in from its own direction.
    float arrived = clamp((uArrival.x - middle.y - column * uScale * 0.3) / uArrival.y, 0.0, 1.0);
    arrived = smoothstep(aMix.y * 0.45, 0.55 + aMix.y * 0.45, arrived);
    float away = 1.0 - arrived;
    vec2 drift = vec2(aMix.z - 0.5, aMix.y - 0.9) * vec2(1.5, 1.3);
    vec2 at = middle + (vec2(p.x, -p.y) + drift * away * away) * uScale;

    vec2 clip = at / uSize * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = uDotSize * uPixelRatio * (0.8 + 0.5 * min(strength, 1.0));
    dot_ = vec4(light / max(strength, 0.001), shown * arrived * clamp(0.42 + strength * 0.8, 0.0, 1.0));
  }
`;
