const TURN = Math.PI * 2;

export type Vector = readonly [number, number, number];

interface Band {
  part: number;
  inner: number;
  outer: number;
  /** Size from front to back. */
  depth: number;
  z?: number;
  /** Number of teeth on the outside, and their height. */
  teeth?: number;
  tooth?: number;
  middle?: readonly [number, number];
  light?: number;
}

interface MetalOptions {
  /** Part of the dots to make, 0..1. */
  share?: number;
  /**
   * How close the dots are. 1 suits an object whose size of 1 fills about 300
   * pixels; something shown at half that size needs 0.5.
   */
  density?: number;
}

/** A place on the floor. */
export type Spot = readonly [x: number, z: number];

/**
 * Moves a path on the floor sideways, and keeps its corners sharp. A positive
 * distance moves it to the right of the direction it runs in.
 */
export function offsetPath(path: readonly Spot[], distance: number, closed = false) {
  const last = path.length - 1;
  const direction = (from: number, to: number): Spot => {
    const x = path[to][0] - path[from][0];
    const z = path[to][1] - path[from][1];
    const length = Math.hypot(x, z) || 1;
    return [x / length, z / length];
  };
  return path.map(([x, z], i): Spot => {
    const isStart = i === 0 && !closed;
    const isEnd = i === last && !closed;
    const next = isEnd ? direction(i - 1, i) : direction(i, i === last ? 0 : i + 1);
    const before = isStart ? next : direction(i === 0 ? last : i - 1, i);
    const sideX = -(before[1] + next[1]);
    const sideZ = before[0] + next[0];
    // In a corner the path has to move further to keep its distance.
    const size = (sideX * sideX + sideZ * sideZ) / 2 || 1;
    return [x + (sideX * distance) / size, z + (sideZ * distance) / size];
  });
}

/**
 * Builds metal out of dots. Unlike createPen, these dots have no colour: they
 * know which way their surface faces, so a shader can light them.
 *
 * Gives two attributes per dot: its place with the number of its part, and the
 * direction it faces with its brightness.
 */
export function createMetal({ share = 1, density = 1 }: MetalOptions = {}) {
  const places: number[] = [];
  const shades: number[] = [];
  const random = Math.random;
  /** Dots on a length of 1, and how many times as many on a width of 1. */
  const perLength = (2600 / TURN) * density * share;
  const perWidth = 34 * density;

  const dot = (part: number, place: Vector, facing: Vector, light: number) => {
    places.push(...place, part);
    shades.push(...facing, light * (0.45 + 0.75 * random()));
  };
  /** Edges face nowhere, which tells the shader that they catch the light. */
  const edge = (part: number, place: Vector, light = 1) =>
    dot(part, place, [0, 0, 0], light);

  const line = (
    part: number,
    count: number,
    from: Vector,
    to: Vector,
    light = 1,
  ) => {
    for (let i = 0; i < count * share; i++) {
      const t = random();
      edge(
        part,
        [
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t,
          from[2] + (to[2] - from[2]) * t,
        ],
        light,
      );
    }
  };

  /** A flat ring with a rectangular cross-section, and teeth if it has any. */
  const band = ({
    part,
    inner,
    outer,
    depth,
    z = 0,
    teeth = 0,
    tooth = 0,
    middle = [0, 0],
    light = 1,
  }: Band) => {
    const rim = (angle: number) => {
      if (!teeth) return outer;
      const phase = (angle * teeth) / TURN;
      const wave = Math.abs((phase - Math.floor(phase)) * 2 - 1);
      return outer + tooth * Math.min(Math.max((wave - 0.3) * 3.2, 0), 1);
    };
    const at = (angle: number, radius: number, depthAt: number): Vector => [
      middle[0] + Math.cos(angle) * radius,
      middle[1] + Math.sin(angle) * radius,
      z + depthAt,
    ];
    const half = depth / 2;
    const around = TURN * outer * perLength;

    for (let i = 0; i < around * (1 + (outer - inner) * perWidth); i++) {
      const angle = random() * TURN;
      const radius = inner + (rim(angle) - inner) * random();
      const side = random() < 0.5 ? -1 : 1;
      dot(part, at(angle, radius, half * side), [0, 0, side], 0.8 * light);
    }
    for (let i = 0; i < around * (1 + depth * perWidth * 0.88); i++) {
      const angle = random() * TURN;
      const isInside = random() < 0.5;
      const way = isInside ? -1 : 1;
      dot(
        part,
        at(angle, isInside ? inner : rim(angle), (random() - 0.5) * depth),
        [Math.cos(angle) * way, Math.sin(angle) * way, 0],
        light,
      );
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < around * 0.62; i++) {
        const angle = random() * TURN;
        edge(part, at(angle, rim(angle), half * side), light);
        edge(part, at(angle, inner, half * side), light);
      }
    }
  };

  /** Engraved marks on the front and back of a ring. Every fifth is longer. */
  const marks = (
    part: number,
    count: number,
    radius: number,
    length: number,
    z: number,
    sides: readonly number[] = [-1, 1],
  ) => {
    for (let i = 0; i < count; i++) {
      const angle = (i * TURN) / count;
      const size = i % 5 === 0 ? length : length * 0.45;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      for (const side of sides) {
        line(
          part,
          size * 300 * density,
          [x * radius, y * radius, z * side],
          [x * (radius - size), y * (radius - size), z * side],
          0.85,
        );
      }
    }
  };

  /** A box, given by its lowest corner and its size. */
  const box = (
    part: number,
    [x, y, z]: Vector,
    [width, height, depth]: Vector,
    light = 1,
  ) => {
    const size = [width, height, depth];
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      for (const side of [0, 1]) {
        const facing = [0, 0, 0];
        facing[axis] = side * 2 - 1;
        const count = size[u] * size[v] * perLength * perWidth * 0.5;
        for (let i = 0; i < count; i++) {
          const place = [x, y, z];
          place[axis] += size[axis] * side;
          place[u] += size[u] * random();
          place[v] += size[v] * random();
          dot(
            part,
            [place[0], place[1], place[2]],
            [facing[0], facing[1], facing[2]],
            0.9 * light,
          );
        }
        // The four edges that run along this axis.
        for (const other of [0, 1]) {
          const from = [x, y, z];
          from[u] += size[u] * side;
          from[v] += size[v] * other;
          const to = [...from];
          to[axis] += size[axis];
          line(
            part,
            (size[axis] * perLength * 0.62) / share,
            [from[0], from[1], from[2]],
            [to[0], to[1], to[2]],
            light,
          );
        }
      }
    }
  };

  /** A standing round column. */
  const column = (
    part: number,
    [x, y, z]: Vector,
    radius: number,
    height: number,
    light = 1,
  ) => {
    const around = TURN * radius * perLength;
    for (let i = 0; i < around * height * perWidth * 0.5; i++) {
      const angle = random() * TURN;
      const out = Math.cos(angle);
      const side = Math.sin(angle);
      dot(
        part,
        [x + out * radius, y + height * random(), z + side * radius],
        [out, 0, side],
        light,
      );
    }
    for (const end of [0, height]) {
      for (let i = 0; i < around; i++) {
        const angle = random() * TURN;
        edge(
          part,
          [x + Math.cos(angle) * radius, y + end, z + Math.sin(angle) * radius],
          light,
        );
      }
    }
  };

  /** A low wall along a path on the floor. */
  const strip = (
    part: number,
    path: readonly Spot[],
    width: number,
    height: number,
    { closed = false, light = 1 } = {},
  ) => {
    const sides = [-1, 1].map((side) => ({
      side,
      spots: offsetPath(path, (side * width) / 2, closed),
    }));
    const [left, right] = sides;
    for (let i = 0; i < path.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % path.length;
      const x = path[j][0] - path[i][0];
      const z = path[j][1] - path[i][1];
      const length = Math.hypot(x, z);
      if (length === 0) continue;
      const along = ({ spots }: { spots: readonly Spot[] }, t: number): Spot => [
        spots[i][0] + (spots[j][0] - spots[i][0]) * t,
        spots[i][1] + (spots[j][1] - spots[i][1]) * t,
      ];
      const surface = length * perLength * perWidth * 0.5;
      for (let n = 0; n < surface * width; n++) {
        const t = random();
        const across = random();
        const a = along(left, t);
        const b = along(right, t);
        dot(
          part,
          [a[0] + (b[0] - a[0]) * across, height, a[1] + (b[1] - a[1]) * across],
          [0, 1, 0],
          0.9 * light,
        );
      }
      for (const wall of sides) {
        const facing: Vector = [(-z / length) * wall.side, 0, (x / length) * wall.side];
        for (let n = 0; n < surface * height; n++) {
          const [px, pz] = along(wall, random());
          dot(part, [px, height * random(), pz], facing, 0.9 * light);
        }
        for (let n = 0; n < length * perLength * 0.62; n++) {
          const [px, pz] = along(wall, random());
          edge(part, [px, height, pz], light);
        }
      }
    }
  };

  return {
    dot,
    edge,
    line,
    band,
    marks,
    box,
    column,
    strip,
    finish: () => ({
      aPlace: new Float32Array(places),
      aShade: new Float32Array(shades),
    }),
  };
}
