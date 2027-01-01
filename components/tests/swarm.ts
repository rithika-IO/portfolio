import { createMetal } from "@/lib/dots/metal";
import { LIGHT, TURN, type Rgb } from "@/lib/dots/pen";

/**
 * A swarm of collectors around a star: one light per automated test, on one
 * orbit per project. This file says where everything is. createSwarm.ts moves
 * and draws it. Distances are in radii of the whole swarm.
 */

export const STAR_RADIUS = 0.19;
/** Lights that still are partly blurred while the next ones start to lock. */
export const LOCKING = 12;
/** Extra steps at the end, so that the flash of the last light fades as well. */
export const LAST_FLASH = 40;

/** From the inside to the outside. Angles are in radians. */
const ORBITS = [
  { from: 0.36, to: 0.385, incline: -0.42, node: 0.5 },
  { from: 0.47, to: 0.495, incline: 0.62, node: 1.9 },
  { from: 0.58, to: 0.605, incline: -0.66, node: 2.7 },
  { from: 0.69, to: 0.715, incline: 0.4, node: 0.4 },
  { from: 0.8, to: 0.97, incline: 0.04, node: 0 },
] as const;
/** Lights side by side on the widest orbit. */
const LANES = 4;

/** How fast a light at distance 1 moves. Closer ones are faster: see angleAt. */
const SPEED = 0.017;

export interface Light {
  radius: number;
  /** Where on the orbit it starts. */
  phase: number;
  incline: number;
  node: number;
}

/** One light per test, in the order of the suites. */
export function placeLights(sizes: readonly number[]): Light[] {
  return sizes.flatMap((size, suite) => {
    const { from, to, incline, node } = ORBITS[suite % ORBITS.length];
    const lanes = to - from > 0.1 ? LANES : 2;
    return Array.from({ length: size }, (_, i): Light => {
      const lane = i % lanes;
      return {
        radius: from + ((to - from) * lane) / (lanes - 1),
        phase: (i / size) * TURN,
        incline,
        node,
      };
    });
  });
}

function turnX([x, y, z]: readonly number[], angle: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x, c * y - s * z, s * y + c * z];
}

function turnY([x, y, z]: readonly number[], angle: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c * x + s * z, y, c * z - s * x];
}

/**
 * Where a light is, as x, y and z. The shader does the same for every dot: this
 * copy finds the light under the pointer, so change both together.
 */
export function placeAt(
  { radius, phase, incline, node }: Light,
  time: number,
  [tilt, turn]: readonly [number, number],
) {
  // Kepler's third law: the time for one orbit grows with the distance ^ 1.5.
  const angle = phase + (time * SPEED) / radius ** 1.5;
  let place = [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
  place = turnY(turnX(place, incline), node);
  place = turnX(turnY(place, turn), tilt);
  const near = 1 / (1 - place[2] * 0.22);
  return [place[0] * near, place[1] * near, place[2]] as const;
}

/** What a dot belongs to. The shader uses the same numbers. */
const KIND = { blur: 0, light: 1, halo: 2, track: 3, surface: 4, wind: 5, arc: 6, metal: 7 };

/** Random numbers around 0 that are mostly small, like a cloud. */
function spread() {
  const random = Math.random;
  return (random() + random() + random() - 1.5) / 1.5;
}

/**
 * All dots of the swarm. Attributes:
 * aOrbit: radius, phase, incline and node, as in Light. For the star: a place
 * aBlur: offset while blurred, and the number of the light
 * aTone: colour, and the kind of dot
 */
export function buildSwarm(
  sizes: readonly number[],
  colors: readonly Rgb[],
  share: number,
) {
  const aOrbit: number[] = [];
  const aBlur: number[] = [];
  const aTone: number[] = [];
  const random = Math.random;
  const add = (
    orbit: readonly number[],
    blur: readonly number[],
    color: Rgb,
    kind: number,
  ) => {
    aOrbit.push(...orbit);
    aBlur.push(...blur);
    aTone.push(...color, kind);
  };

  // The star, as places on a ball.
  const onBall = () => {
    const y = random() * 2 - 1;
    const angle = random() * TURN;
    const ring = Math.sqrt(1 - y * y);
    return [Math.cos(angle) * ring, y, Math.sin(angle) * ring];
  };
  for (let i = 0; i < 26_000 * share; i++) {
    const place = onBall().map((value) => value * STAR_RADIUS);
    const isDark = random() < 0.3;
    add([...place, random()], [0, 0, 0, -1], isDark ? LIGHT.brass : LIGHT.bone, KIND.surface);
  }
  for (let i = 0; i < 15_000 * share; i++) {
    const color = random() < 0.6 ? LIGHT.red : LIGHT.brass;
    add([...onBall(), random()], [0, 0, 0, -1], color, KIND.wind);
  }
  // Arcs of glowing hydrogen. On the sun they really are this red.
  for (let arc = 0; arc < 11; arc++) {
    const [x, y, z] = onBall();
    const side = [-z, 0, x].map((value) => value / Math.hypot(x, z));
    const width = 0.16 + 0.22 * random();
    const height = 0.12 + 0.26 * random();
    for (let i = 0; i < 260 * share; i++) {
      const t = random() * Math.PI;
      const out = 1 + Math.sin(t) * height + spread() * 0.02;
      const along = Math.cos(t) * width;
      const place = [x, y, z].map(
        (value, axis) => (value * out + side[axis] * along) * STAR_RADIUS,
      );
      add([...place, random()], [0, 0, 0, -1], LIGHT.red, KIND.arc);
    }
  }

  // Two rings of dark metal: a large one around the swarm, and a small one
  // around the star. They lie flat, so y and z change places.
  const metal = createMetal({ density: 1.5, share });
  metal.band({ part: 0, inner: 1.045, outer: 1.11, depth: 0.045, teeth: 108, tooth: 0.022 });
  metal.marks(0, 180, 1.1, 0.035, 0.0235);
  metal.band({ part: 1, inner: 0.262, outer: 0.29, depth: 0.03, light: 0.8 });
  const { aPlace, aShade } = metal.finish();
  for (let i = 0; i < aPlace.length; i += 4) {
    add(
      [aPlace[i], aPlace[i + 2], aPlace[i + 1], aPlace[i + 3]],
      [aShade[i], aShade[i + 2], aShade[i + 1], -1],
      [aShade[i + 3], 0, 0],
      KIND.metal,
    );
  }

  // The orbits, as thin lines.
  let index = 0;
  const lights = placeLights(sizes);
  const perLight = Math.round(30 * share);
  sizes.forEach((size, suite) => {
    const color = colors[suite];
    const radii = new Set(lights.slice(index, index + size).map(({ radius }) => radius));
    const { incline, node } = lights[index];
    for (const radius of radii) {
      for (let i = 0; i < 900 * radius * share; i++) {
        add([radius, random() * TURN, incline, node], [0, 0, 0, index], color, KIND.track);
      }
    }
    for (const light of lights.slice(index, index + size)) {
      const orbit = [light.radius, light.phase, light.incline, light.node];
      for (let i = 0; i < perLight; i++) {
        add(orbit, [spread(), spread(), spread(), index], color, KIND.blur);
      }
      add(orbit, [0, 0, 0, index], color, KIND.halo);
      add(orbit, [0, 0, 0, index], color, KIND.light);
      index += 1;
    }
  });

  return {
    aOrbit: new Float32Array(aOrbit),
    aBlur: new Float32Array(aBlur),
    aTone: new Float32Array(aTone),
  };
}

/** Runs on the graphics card for every dot. See renderer.ts. */
export const SWARM_SHADER = `
  attribute vec4 aOrbit, aBlur, aTone;
  uniform vec2 uSize, uView, uChosen;
  uniform float uScale, uTime, uLocked, uHover, uPixelRatio, uDotSize, uPower;
  varying vec4 dot_;

  vec3 turnX(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
  }
  vec3 turnY(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  }

  void main() {
    float kind = aTone.a, index = aBlur.w, seed = aOrbit.w;
    vec3 p, color = aTone.rgb;
    float alpha = 1.0, size = 1.0;

    if (kind > 6.5) {
      // Metal has no colour of its own. It shows the light of the star.
      vec3 facing = aBlur.xyz;
      float isEdge = 1.0 - step(0.5, dot(facing, facing));
      p = turnY(aOrbit.xyz, uTime * (seed < 0.5 ? 0.012 : -0.09));
      facing = turnY(facing, uTime * (seed < 0.5 ? 0.012 : -0.09));
      if (seed > 0.5) { p = turnX(p, 0.9); facing = turnX(facing, 0.9); }
      float lit = mix(0.34 + 0.8 * max(dot(facing, -normalize(p)), 0.0), 1.0, isEdge);
      p = turnX(turnY(p, uView.y), uView.x);
      facing = turnX(turnY(facing, uView.y), uView.x);
      float shows = mix(smoothstep(-0.02, 0.12, facing.z + p.z * 0.12), 1.0, isEdge);
      color = mix(vec3(0.95, 0.42, 0.26), vec3(0.95, 0.86, 0.74), 0.35 + 0.4 * isEdge);
      alpha = aTone.r * lit * shows * uPower * 0.72 * mix(0.6, 1.0, smoothstep(-1.0, 0.6, p.z));
      if (p.z < 0.0) alpha *= smoothstep(${STAR_RADIUS.toFixed(3)} * 0.97, ${STAR_RADIUS.toFixed(3)} * 1.03, length(p.xy));
      size = 1.3;
    } else if (kind > 3.5) {
      p = turnY(aOrbit.xyz, uTime * 0.05);
      vec3 out_ = normalize(p);
      if (kind < 4.5) {
        // The surface boils: bright and dark spots that come and go.
        float boil = sin(p.x * 61.0 + uTime * 0.7) * sin(p.y * 53.0 - uTime * 0.5)
          * sin(p.z * 57.0 + uTime * 0.6);
        // The edge of a star is darker and redder than its middle.
        vec3 seen = turnX(turnY(out_, uView.y), uView.x);
        float middle = smoothstep(0.0, 0.85, seen.z);
        color = mix(vec3(0.98, 0.36, 0.2), mix(color, vec3(1.0, 0.95, 0.86), 0.5), 0.25 + 0.75 * middle);
        alpha = 0.62 + 0.5 * boil;
        size = 2.2;
      } else if (kind < 5.5) {
        // Light that leaves the star, in streams of different lengths.
        float age = fract(seed + uTime * 0.045);
        float stream = 0.5 + 0.5 * sin(out_.x * 9.0 + 2.0) * sin(out_.y * 7.0) * sin(out_.z * 8.0 + 1.0);
        p *= ${STAR_RADIUS.toFixed(3)} * (1.0 + age * (0.5 + 1.1 * stream));
        alpha = 0.5 * (1.0 - age) * (1.0 - age);
        size = 1.3;
      } else {
        alpha = 0.5 + 0.3 * sin(uTime * 0.8 + seed * 6.3);
        size = 1.4;
      }
      alpha *= uPower;
      p = turnX(turnY(p, uView.y), uView.x);
      // The side that faces away is hidden by the star itself.
      if (kind < 4.5) alpha *= smoothstep(-0.01, 0.05, p.z);
    } else {
      float angle = aOrbit.y + uTime * ${SPEED.toFixed(4)} / pow(aOrbit.x, 1.5);
      p = vec3(cos(angle), 0.0, sin(angle)) * aOrbit.x;
      p = turnY(turnX(p, aOrbit.z), aOrbit.w);

      float locked = clamp((uLocked - index) / ${LOCKING.toFixed(1)}, 0.0, 1.0);
      locked = locked * locked * (3.0 - 2.0 * locked);
      float flash = exp(-pow((uLocked - index - ${LOCKING.toFixed(1)}) / 11.0, 2.0));
      float isHovered = 1.0 - step(0.5, abs(uHover - index));
      bool isChosen = index >= uChosen.x && index < uChosen.y;
      float fade = isChosen ? 1.0 : 0.16;

      if (kind < 0.5) {
        // Before it is measured, a light is everywhere in its cloud at once.
        float drift = 1.0 + 0.16 * sin(uTime * 1.3 + aBlur.x * 40.0);
        p += aBlur.xyz * 0.085 * (1.0 - locked) * drift;
        alpha = 0.42 * (1.0 - locked);
        size = 1.5;
      } else if (kind < 1.5) {
        color = mix(color, vec3(1.0, 0.97, 0.9), max(0.16 + 0.6 * flash, isHovered));
        alpha = locked;
        size = 4.6 + 3.0 * flash + 3.4 * isHovered;
      } else if (kind < 2.5) {
        alpha = locked * (0.2 + 0.4 * flash + 0.5 * isHovered);
        size = 14.0 + 14.0 * flash + 14.0 * isHovered;
      } else {
        alpha = 0.2;
        size = 1.0;
      }
      alpha *= max(fade, isHovered);
      p = turnX(turnY(p, uView.y), uView.x);
      // Collectors behind the star turn their bright side to us.
      if (kind < 2.5) alpha *= mix(1.0, 0.72, smoothstep(-0.5, 0.7, p.z));
      if (p.z < 0.0) alpha *= smoothstep(${STAR_RADIUS.toFixed(3)} * 0.97, ${STAR_RADIUS.toFixed(3)} * 1.03, length(p.xy));
    }

    float near = 1.0 / (1.0 - p.z * 0.22);
    vec2 place = uSize * 0.5 + p.xy * vec2(1.0, -1.0) * near * uScale;
    gl_Position = vec4(place / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    gl_PointSize = uPixelRatio * uDotSize * size * near;
    dot_ = vec4(color, clamp(alpha, 0.0, 1.0));
  }
`;
