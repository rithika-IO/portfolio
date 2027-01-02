import { gsap } from "gsap";
import { createDotRenderer, type DotRenderer } from "@/lib/dots/renderer";
import { buildGate, GATE, loadKeepers } from "./gateDots";
import { GATE_SHADER, START } from "./gateShader";

const MAX_DPR = 1.75;
const PHONE = 768;
/** Size of half the gate, compared to the height and width of the window. */
const SIZE = { height: 0.316, width: 0.4 };
/** Narrower than this, compared to half the gate, there is no wall to stand at. */
const ROOM_FOR_KEEPERS = 4.3;
/** One sixth of a turn. The gear has 24 teeth, so it ends as it started. */
const TURN = Math.PI / 3;

interface GateOptions {
  gate: HTMLCanvasElement;
  keepers: HTMLCanvasElement;
  /** The dark sheet behind the gate. */
  cover: HTMLElement;
  /** The page can start now. It is still covered for a moment. */
  onUnlock: () => void;
  onEnd: () => void;
}

/**
 * Plays the gate once: two keepers light their lamps, the logo locks the gate,
 * its gear turns, and we fly through into the page. Returns how to stop it, or
 * null when this browser cannot draw it.
 */
export function createGate({ gate, keepers, cover, onUnlock, onEnd }: GateOptions) {
  const share = window.innerWidth < PHONE ? 0.5 : 1;
  const gateDots = createDotRenderer(gate, {
    vertexShader: GATE_SHADER,
    attributes: buildGate(share),
  });
  if (!gateDots) return null;

  const abort = new AbortController();
  const drawn: DotRenderer[] = [gateDots];
  const state = {
    lit: 0, lamp: 0, lock: 0, beam: 0, open: 0, shown: 1, turn: 0, camera: START,
  };
  let width = 1;
  let height = 1;
  let scale = 1;
  let pixelRatio = 1;

  const measure = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    scale = Math.min(height * SIZE.height, width * SIZE.width);
    pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    for (const renderer of drawn) renderer.resize(width, height, pixelRatio);
  };
  measure();

  const draw = (time: number) => {
    const uniforms = {
      uSize: [width, height],
      uMiddle: height / 2 + (1.5 - GATE.top / 2) * scale,
      uScale: scale,
      uCamera: state.camera,
      uLit: state.lit,
      uLamp: state.lamp,
      uLock: state.lock,
      uBeam: state.beam,
      uOpen: state.open,
      uShown: state.shown,
      uTurn: state.turn,
      uTime: time,
      uPixelRatio: pixelRatio,
      uDotSize: Math.min(Math.max(scale / 125, 1.5), 2.5),
    };
    for (const renderer of drawn) renderer.draw(uniforms);
  };

  if (width / scale > ROOM_FOR_KEEPERS) {
    loadKeepers(share, abort.signal)
      .then((attributes) => {
        if (abort.signal.aborted) return;
        const renderer = createDotRenderer(keepers, {
          vertexShader: GATE_SHADER,
          attributes,
        });
        if (!renderer) return;
        drawn.push(renderer);
        measure();
      })
      // The gate also works without them.
      .catch(() => undefined);
  }

  const timeline = gsap
    .timeline({ onComplete: onEnd })
    .to(state, { lit: 1, duration: 1.1, ease: "sine.inOut" }, 0)
    .to(state, { lamp: 1, duration: 0.5, ease: "power2.out" }, 0.4)
    .to(state, { lock: 1, duration: 0.8, ease: "power2.out" }, 0.45)
    .to(state, { turn: TURN, duration: 0.75, ease: "power2.inOut" }, 1.1)
    .to(state, { beam: 1, duration: 0.4, ease: "power2.in" }, 1.45)
    // The page needs a moment to start, so it does that while the gate waits.
    .call(onUnlock, undefined, 1.86)
    .to(state, { open: 1, duration: 0.95, ease: "power2.inOut" }, 1.95)
    .to(state, { camera: -0.8, duration: 1.15, ease: "power1.in" }, 2.05)
    .to(cover, { opacity: 0, duration: 0.45, ease: "power1.inOut" }, 2.72)
    .to(state, { shown: 0, duration: 0.3 }, 2.9);

  gsap.ticker.add(draw);
  window.addEventListener("resize", measure, { signal: abort.signal });

  return () => {
    abort.abort();
    timeline.kill();
    gsap.ticker.remove(draw);
    for (const renderer of drawn) renderer.dispose();
    // Browsers only allow a few of these, and the page needs them. In
    // development React starts everything twice, on the same canvas, so this
    // waits to see if the canvas is really gone.
    window.setTimeout(() => {
      for (const canvas of [gate, keepers]) {
        if (canvas.isConnected) continue;
        canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
      }
    });
  };
}
