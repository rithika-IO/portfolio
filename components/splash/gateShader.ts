import { GATE, LOCK, PART } from "./gateDots";

/** How far the camera stands from the gate at the start, in units of the gate. */
export const START = 5;

const number = (value: number) => value.toFixed(3);

/** Runs on the graphics card for every dot of the gate. See renderer.ts. */
export const GATE_SHADER = `
  /** Place, and the part it belongs to. */
  attribute vec4 aPlace;
  /** Colour and brightness. */
  attribute vec4 aTone;
  /** Random numbers, 0..1. */
  attribute vec4 aMix;
  uniform vec2 uSize;
  /** Height on the screen of the middle of the gate, in pixels. */
  uniform float uMiddle;
  /** Pixels for one unit at the start. */
  uniform float uScale;
  /** Distance from the camera to the gate. Below 0 we are through. */
  uniform float uCamera;
  /** All 0..1: lights of the gate, lamps, lock, gap, doors, and everything. */
  uniform float uLit, uLamp, uLock, uBeam, uOpen, uShown;
  /** Angle of the gear. */
  uniform float uTurn;
  uniform float uTime, uPixelRatio, uDotSize;
  varying vec4 dot_;

  const vec2 LOCK = vec2(0.0, ${number(LOCK.y)});
  const vec3 RED = vec3(1.0, 0.294, 0.243);
  const vec3 MUTED = vec3(0.725, 0.69, 0.627);
  const vec3 CYAN = vec3(0.31, 0.89, 0.941);

  float isPart(float part) { return 1.0 - step(0.5, abs(aPlace.w - part)); }

  void main() {
    vec3 p = aPlace.xyz;
    vec3 color = aTone.rgb;
    float alpha = aTone.a;
    float gear = isPart(${number(PART.gear)});
    float lock = max(gear, isPart(${number(PART.letters)}));
    float leaf = max(lock, isPart(${number(PART.leaf)}));
    float beam = isPart(${number(PART.beam)});
    float atom = isPart(${number(PART.atom)});
    float keeper = isPart(${number(PART.keeper)});

    // The gear turns, and its light stays red on the left and cyan on the right.
    float s = sin(uTurn * gear), c = cos(uTurn * gear);
    p.xy = LOCK + mat2(c, -s, s, c) * (p.xy - LOCK);
    float across = (p.x / ${number(LOCK.radius)}) * 0.5 + 0.5;
    vec3 metal = mix(mix(RED, MUTED, smoothstep(0.1, 0.44, across)), CYAN, smoothstep(0.56, 0.9, across));
    color = mix(color, metal, gear);

    // The dots of the lock come together from all around.
    float here = smoothstep(aMix.x * 0.5, 0.5 + aMix.x * 0.5, uLock);
    float away = (1.0 - here) * (1.0 - here) * lock;
    float from = aMix.y * 6.283;
    p.xy += vec2(cos(from), sin(from)) * away * (0.25 + aMix.z);
    alpha *= mix(1.0, here, lock);

    // Each half of the gate swings away from us around its hinges.
    float side = p.x < 0.0 ? -1.0 : 1.0;
    float reach = (1.0 - abs(p.x)) * leaf;
    float swing = uOpen * 1.42;
    p.x = mix(p.x, side * (1.0 - reach * cos(swing)), leaf);
    p.z -= reach * sin(swing);

    // Light climbs up the walls. The lamps and the lock have their own.
    float climb = p.y / ${number(GATE.top * 1.5)} + aMix.x * 0.12;
    float lit = smoothstep(climb * 0.72, climb * 0.72 + 0.28, uLit);
    float own = max(max(lock, beam), max(atom, keeper));
    alpha *= mix(mix(0.16 * uLit, 1.0, lit), 1.0, own);
    alpha *= mix(1.0, mix(0.16 * smoothstep(0.0, 0.3, uLit), 1.0, uLamp), keeper);
    alpha *= mix(1.0, uBeam * (1.0 - uOpen) * (0.7 + 0.3 * sin(uTime * 9.0 + aMix.y * 40.0)), beam);

    // Seen only through the open part of the gate.
    float through = p.x * uCamera / max(uCamera - p.z, 0.01);
    float gap = 1.0 - cos(swing);
    alpha *= mix(1.0, step(abs(through), max(gap, step(uCamera, 0.3) * 99.0)) * uOpen, atom);

    float far = uCamera - p.z;
    float scale = uScale * ${number(START)} / max(far, 0.01);
    vec2 place = vec2(uSize.x * 0.5 + p.x * scale, uMiddle - (p.y - 1.5) * scale);
    // Dots right in front of the camera would be large blurry spots.
    alpha *= smoothstep(0.1, 0.9, far) * uShown;
    alpha *= 0.88 + 0.12 * sin(uTime * 3.0 + aMix.z * 50.0);
    gl_Position = vec4(place / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    gl_PointSize = uPixelRatio * uDotSize * (0.85 + 0.4 * aMix.y) * min(mix(1.0, scale / uScale, 0.5), 2.2);
    dot_ = vec4(color, clamp(alpha, 0.0, 1.0));
  }
`;
