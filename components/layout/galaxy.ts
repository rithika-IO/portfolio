import { LIGHT, TURN } from "@/lib/dots/pen";

/** The two long arms, and how tightly they are wound. */
const ARMS = 2;
const PITCH = 0.36;
const KIND = { galaxy: 0, sky: 1 };

/** Random numbers around 0 that are mostly small. */
function spread() {
  const random = Math.random;
  return (random() + random() + random() + random() - 2) / 2;
}

/**
 * A spiral galaxy of stars, and single stars all over the sky. Attributes:
 * aStar: distance from the middle, angle, height and a random number. For the
 * sky: the place on the screen, 0..1
 * aTone: colour, and the kind of star
 */
export function buildGalaxy(share: number) {
  const aStar: number[] = [];
  const aTone: number[] = [];
  const random = Math.random;
  const { bone, brass, red, cyan, violet } = LIGHT;

  // The old stars in the middle are warm.
  for (let i = 0; i < 24_000 * share; i++) {
    const radius = Math.abs(spread()) ** 1.15 * 0.55;
    const height = spread() * 0.3 * Math.exp(-radius * 6);
    aStar.push(radius, random() * TURN, height, random());
    aTone.push(...(random() < 0.55 ? bone : brass), KIND.galaxy);
  }
  // New stars are born in the arms, so they are blue there, with clouds of red
  // hydrogen between them.
  for (let i = 0; i < 74_000 * share; i++) {
    const radius = 0.1 + 0.9 * random() ** 0.95;
    const arm = Math.floor(random() * ARMS);
    const isBetween = random() < 0.34;
    const across = isBetween ? random() * TURN : spread() * (0.5 + 0.5 * (1 - radius));
    const angle = Math.log(radius / 0.1) / PITCH + (arm * TURN) / ARMS + across;
    aStar.push(radius, angle, spread() * 0.028, random());
    const pick = random();
    const color = isBetween
      ? pick < 0.6 ? bone : violet
      : pick < 0.36 ? cyan : pick < 0.62 ? violet : pick < 0.8 ? red : bone;
    aTone.push(...color, KIND.galaxy);
  }
  for (let i = 0; i < 1500 * share; i++) {
    aStar.push(random(), random(), 0, random());
    aTone.push(...(random() < 0.75 ? bone : random() < 0.5 ? cyan : brass), KIND.sky);
  }
  // In mixed order, so drawing fewer stars takes them from everywhere.
  const count = aStar.length / 4;
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const mixed = (values: readonly number[]) => {
    const result = new Float32Array(values.length);
    order.forEach((from, to) => {
      for (let k = 0; k < 4; k++) result[to * 4 + k] = values[from * 4 + k];
    });
    return result;
  };
  return { aStar: mixed(aStar), aTone: mixed(aTone) };
}

/** Runs on the graphics card for every star. See renderer.ts. */
export const GALAXY_SHADER = `
  attribute vec4 aStar, aTone;
  uniform vec2 uSize, uMiddle, uEye;
  uniform vec4 uWords;
  /** Place and scale of the last human, in pixels. See scripts/statues.py. */
  uniform vec3 uHuman;
  uniform float uScale, uTime, uLit, uPixelRatio, uDotSize;
  varying vec4 dot_;

  /** 0 behind the last human, and 1 beside it. */
  float beside(vec2 p) {
    float head = length((p - vec2(0.0, 0.74)) / vec2(0.27, 0.37)) - 1.0;
    float body = p.y < -0.5
      ? 0.82 + (-0.5 - p.y) * 0.16
      : mix(0.82, 0.24, pow(clamp((p.y + 0.5) / 0.36, 0.0, 1.0), 0.7));
    body = mix(body, 0.11, smoothstep(-0.14, -0.06, p.y)) * step(p.y, 0.6);
    return smoothstep(0.0, 0.06, min(head, abs(p.x) - body));
  }

  void main() {
    float seed = aStar.w;
    vec2 place;
    float alpha, size, onAt;
    if (aTone.a > 0.5) {
      place = aStar.xy * uSize;
      onAt = 0.12 + 0.7 * seed;
      alpha = 0.25 + 0.6 * fract(seed * 91.0);
      size = 1.0 + 1.6 * pow(fract(seed * 37.0), 4.0);
    } else {
      float angle = aStar.y - uTime * 0.016;
      vec3 p = vec3(cos(angle) * aStar.x, aStar.z, sin(angle) * aStar.x);
      // Seen from above at an angle, and turned a little on the screen.
      float tilt = 0.8 + uEye.y, c = cos(tilt), s = sin(tilt);
      p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
      float roll = -0.2 + uEye.x; c = cos(roll); s = sin(roll);
      p.xy = mat2(c, s, -s, c) * p.xy;
      float near = 1.0 / (1.0 - p.z * 0.28);
      place = uMiddle + p.xy * vec2(1.0, -1.0) * near * uScale;
      // It lights up from the middle to the ends of the arms.
      onAt = 0.06 + 0.82 * aStar.x + 0.08 * seed;
      float core = exp(-aStar.x * 7.0);
      alpha = 0.42 + 0.5 * core + 0.4 * pow(fract(seed * 53.0), 4.0);
      size = (1.15 + 2.2 * pow(fract(seed * 17.0), 9.0) + 0.3 * core) * near;
    }
    float on = smoothstep(onAt, onAt + 0.07, uLit);
    float flash = on * (1.0 - smoothstep(onAt + 0.07, onAt + 0.2, uLit));
    alpha *= on * (0.86 + 0.14 * sin(uTime * (0.8 + seed) + seed * 80.0)) + flash * 0.5;
    // Darker behind the words, so they stay easy to read.
    vec2 away = abs(place - uWords.xy) / uWords.zw;
    alpha *= mix(0.34, 1.0, smoothstep(0.7, 1.25, max(away.x, away.y)));
    alpha *= beside((place - uHuman.xy) / uHuman.z * vec2(1.0, -1.0));
    gl_Position = vec4(place / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    gl_PointSize = uPixelRatio * uDotSize * size * (1.0 + flash * 0.5) * 1.35;
    dot_ = vec4(aTone.rgb, clamp(alpha, 0.0, 1.0));
  }
`;
