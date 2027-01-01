import { smooth, within } from "@/components/system-map/timeline";
import { sampleOrbital } from "@/lib/dots/orbital";
import { createQualityGuard } from "@/lib/dots/quality";
import { createDotRenderer } from "@/lib/dots/renderer";
import { PALETTE } from "@/lib/theme";
import { buildCathedral } from "./cathedral";
import { buildInstrument } from "./instrument";
import { drawLetters, measureHeadline, type Headline } from "./headline";
import { PORTRAIT, type PortraitDots } from "./portraitDots";
import {
  ATOM_SHADER,
  CATHEDRAL_SHADER,
  INSTRUMENT_SHADER,
  PORTRAIT_SHADER,
} from "./shaders";

/** Same width as the md breakpoint, where the headline becomes one line. */
const PHONE = 768;
/** Share of the scroll spent flying. The rest holds About still for reading. */
const FLIGHT_END = 0.82;
/**
 * Share of the flight in which About appears. The "O" fills more than half of
 * the screen by then, and its edges are still visible at the end, so there is
 * never an empty screen.
 */
const ARRIVAL = [0.86, 0.95] as const;
/** Higher follows the scrollbar more tightly. */
const DAMPING = 13;
/** Seconds after the start: the atom becomes the portrait, then light spreads. */
const SETTLE = [0.35, 2.3] as const;
const LIGHT_UP = [1.75, 3.4] as const;
/** Size of the atom compared with the machine around it. */
const ATOM_SIZE = 1.75;
const NOWHERE = [-999, -999] as const;

type Pair = readonly [number, number];

export interface OpeningElements {
  track: HTMLElement;
  stage: HTMLElement;
  hero: HTMLElement;
  about: HTMLElement;
  /** From back to front. */
  canvas: Record<
    "atom" | "instrument" | "cathedral" | "letters" | "portrait",
    HTMLCanvasElement
  >;
}

interface Layout {
  width: number;
  height: number;
  isPhone: boolean;
  pixelRatio: number;
  dotRatio: number;
  /** The size that the atom and the cathedral are fitted to. */
  span: number;
  headline: Headline;
  /** Left, top, width and height of the portrait. */
  box: readonly [number, number, number, number];
  /** Where the atom beside About is, and the radius of its machine. */
  atom: { middle: number[]; size: number };
}

export interface Opening {
  dispose: () => void;
}

/**
 * Runs the opening: an atom becomes the portrait, a cathedral lights up behind
 * it, and scrolling flies through the "O" of the headline into About. Returns
 * null when the browser has no WebGL.
 */
export function createOpening(
  { track, stage, hero, about, canvas }: OpeningElements,
  dots: PortraitDots,
  onFailure: () => void,
): Opening | null {
  const find = (name: string) =>
    hero.querySelector<HTMLElement>(`[data-${name}]`);
  const photo = find("photo");
  const shade = find("shade");
  const headlineBox = find("headline-group");
  const aboutContent = about.querySelector<HTMLElement>("[data-about-content]");
  /** The note about the atom. Hidden on short screens, and then 0 high. */
  const noteBox = about.querySelector<HTMLElement>("[data-about-note]");
  const letters = canvas.letters.getContext("2d");
  if (!photo || !shade || !headlineBox || !aboutContent) return null;
  if (!letters) return null;

  const startsOnPhone = stage.clientWidth < PHONE;
  const portrait = createDotRenderer(canvas.portrait, {
    vertexShader: PORTRAIT_SHADER,
    attributes: {
      aHome: dots.home,
      aEdge: dots.edge,
      aCloud: sampleOrbital(dots.count),
    },
  });
  const cathedral = createDotRenderer(canvas.cathedral, {
    vertexShader: CATHEDRAL_SHADER,
    attributes: buildCathedral(startsOnPhone ? 0.62 : 1),
  });
  const atom = createDotRenderer(canvas.atom, {
    vertexShader: ATOM_SHADER,
    attributes: { aCloud: sampleOrbital(startsOnPhone ? 24_000 : 42_000) },
  });
  const instrument = createDotRenderer(canvas.instrument, {
    vertexShader: INSTRUMENT_SHADER,
    attributes: buildInstrument(startsOnPhone ? 0.4 : 1, !startsOnPhone),
  });
  const renderers = [portrait, cathedral, atom, instrument];
  if (!portrait || !cathedral || !atom || !instrument) {
    for (const renderer of renderers) renderer?.dispose();
    return null;
  }

  let layout: Layout;
  let progress = 0;
  let drawnFlight = -1;
  let drawnArrival = -1;
  let lastLens = "";
  let mouse: Pair = NOWHERE;
  const eye = [0, 0];
  let time = 0;
  let bornAt = 0;
  let lastFrame = 0;
  let rafId = 0;

  const readProgress = () => {
    const { top, height } = track.getBoundingClientRect();
    return within(-top, [0, height - layout.height]);
  };

  const measure = () => {
    // Undo the flight, so the headline is measured where it really is.
    hero.style.transform = "";
    const { left, top } = stage.getBoundingClientRect();
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const isPhone = width < PHONE;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const headline = measureHeadline(letters, headlineBox, { left, top });

    const ratio = PORTRAIT.width / PORTRAIT.height;
    const room = height - headline.bottom;
    const portraitHeight = isPhone
      ? Math.min(room * 0.8, width * 1.02)
      : Math.min(room, (width * (width < 1000 ? 0.6 : 0.46)) / ratio);
    const portraitWidth = portraitHeight * ratio;
    const box = [
      (width - portraitWidth) / 2 - portraitWidth * 0.03,
      isPhone ? headline.bottom : height - portraitHeight,
      portraitWidth,
      portraitHeight,
    ] as const;
    for (const { style } of [photo, shade]) {
      style.left = `${box[0]}px`;
      style.top = `${box[1]}px`;
      style.width = `${box[2]}px`;
      style.height = `${box[3]}px`;
    }

    // On a phone the atom gets the room below the text. If there is not enough,
    // it slides off the bottom of the screen and stays clear of the text.
    const textEnd = aboutContent.offsetTop + aboutContent.offsetHeight;
    const phoneRoom = height - textEnd - (noteBox ? noteBox.offsetHeight * 2 : 0);
    const phoneSize = Math.min(
      Math.max(phoneRoom * 0.4, width * 0.24),
      width * 0.36,
    );
    const atomLayout = isPhone
      ? { middle: [width * 0.5, textEnd + phoneSize * 1.2], size: phoneSize }
      : {
          middle: [width * 0.75, height * 0.505],
          size: Math.min(height * 0.37, width * 0.212),
        };

    layout = {
      width,
      height,
      isPhone,
      pixelRatio,
      dotRatio: Math.max(
        Math.min(pixelRatio, 1.5) * quality.level,
        Math.min(pixelRatio, 0.9),
      ),
      span: isPhone ? Math.min(height, width * 1.18) : height,
      headline,
      box,
      atom: atomLayout,
    };
    canvas.letters.width = Math.round(width * pixelRatio);
    canvas.letters.height = Math.round(height * pixelRatio);
    for (const renderer of [portrait, cathedral, atom, instrument]) {
      renderer.resize(width, height, layout.dotRatio);
    }
    drawnFlight = -1;
    lastLens = "";
  };
  const quality = createQualityGuard(() => measure());

  const draw = (age: number, seconds: number) => {
    const { width, height, isPhone, pixelRatio, span, headline, box } = layout;
    const { hole } = headline;
    const flight = within(progress, [0, FLIGHT_END]);

    // The hole has to grow until it is wider than the screen.
    const scale = ((width / hole.width) * 1.15) ** (flight ** 1.4);
    const drift = smooth(within(flight, [0, 0.75]));
    const centerX = hole.x + (width / 2 - hole.x) * drift;
    const centerY = hole.y + (height / 2 - hole.y) * drift;
    const moveX = centerX - hole.x * scale;
    const moveY = centerY - hole.y * scale;

    // The letters only change while flying.
    if (flight !== drawnFlight) {
      drawnFlight = flight;
      const view = { scale, moveX, moveY, pixelRatio };
      const isFlying = flight > 0 && flight < 1;
      drawLetters(letters, isFlying ? headline : null, view, {
        text: PALETTE.bone,
        hole: PALETTE.void,
        // Fades in, so the dots behind the "O" do not vanish at once. It opens
        // again for About, when the cathedral is no longer drawn.
        holeOpacity: flight < ARRIVAL[0] ? within(flight, [0, 0.12]) : 0,
      });

      // The canvas takes over the headline, because it stays sharp up close.
      headlineBox.style.visibility = flight > 0 ? "hidden" : "";
      const opacity = 1 - within(scale, [1.5, 4.5]);
      hero.style.transform =
        flight > 0
          ? `translate(${moveX}px, ${moveY}px) scale(${scale})`
          : "";
      hero.style.opacity = String(opacity);
      hero.style.visibility = opacity > 0 ? "" : "hidden";
    }

    const arrival = smooth(within(flight, ARRIVAL));
    if (arrival !== drawnArrival) {
      drawnArrival = arrival;
      about.style.opacity = String(arrival);
      about.style.visibility = arrival > 0 ? "visible" : "hidden";
      aboutContent.style.transform = `scale(${0.94 + 0.06 * arrival})`;
    }

    const shared = {
      uSize: [width, height],
      uTime: time,
      uPixelRatio: layout.dotRatio,
    };

    // The view into the cathedral follows the mouse, and sways a little.
    const hasMouse = mouse !== NOWHERE;
    const aimX = hasMouse ? (mouse[0] / width - 0.5) * 0.9 : 0;
    const aimY = hasMouse ? (0.5 - mouse[1] / height) * 0.5 : 0;
    const follow = 1 - Math.exp(-3 * seconds);
    eye[0] += (aimX - eye[0]) * follow;
    eye[1] += (aimY - eye[1]) * follow;
    const cathedralOpacity = 1 - within(scale, [2, 7]);
    canvas.cathedral.style.opacity = String(cathedralOpacity);
    if (cathedralOpacity > 0) {
      cathedral.draw(
        {
          ...shared,
          uMiddle: [width / 2, isPhone ? box[1] + box[3] * 0.4 : height * 0.54],
          uSpan: span,
          uEye: [
            eye[0] + Math.sin(time * 0.35) * 0.12,
            eye[1] + Math.sin(time * 0.27) * 0.06,
          ],
          uLit: smooth(within(age, LIGHT_UP)),
          uForward: within(flight, [0, 0.5]) * 9,
        },
        quality.share,
      );
    } else cathedral.clear();

    const settle = within(age, SETTLE);
    photo.style.opacity = String(
      smooth(within(settle, [0.8, 1])) * 0.9 * (1 - within(flight, [0, 0.12])),
    );
    shade.style.opacity = String(
      smooth(within(settle, [0.5, 0.85])) * (1 - within(flight, [0, 0.1])),
    );
    // The photo is clearest where the visitor looks.
    const lens = `radial-gradient(circle ${isPhone ? 110 : 190}px at ${Math.round(mouse[0] - box[0])}px ${Math.round(mouse[1] - box[1])}px, #000 25%, #0007 100%), linear-gradient(#000 52%, transparent 92%)`;
    if (lens !== lastLens) {
      lastLens = lens;
      photo.style.maskImage = lens;
      photo.style.maskComposite = "intersect";
    }
    if (hero.style.visibility !== "hidden") {
      portrait.draw(
        {
          ...shared,
          uMouse: mouse,
          uMiddle: [box[0] + box[2] / 2, box[1] + box[3] * 0.45],
          uBox: box,
          uSpan: span,
          uSettle: settle,
          uBurst: within(flight, [0, 0.32]) ** 1.5,
          uDotSize: Math.max(isPhone ? 0.8 : 0.75, box[3] / 600),
        },
        quality.share * (isPhone ? 0.6 : 1),
      );
    } else portrait.clear();

    // The atom and its machine arrive together with the text.
    if (arrival > 0) {
      const { middle, size } = layout.atom;
      const radius = (0.88 + 0.12 * arrival) * size;
      atom.draw(
        {
          ...shared,
          uMiddle: middle,
          uScale: radius * ATOM_SIZE,
          uAlpha: (isPhone ? 0.39 : 0.47) * arrival,
        },
        quality.share,
      );
      instrument.draw(
        {
          ...shared,
          uMiddle: middle,
          uEye: eye,
          uScale: radius,
          uAlpha: arrival,
        },
        1,
      );
    } else {
      atom.clear();
      instrument.clear();
    }
  };

  const tick = (now: number) => {
    rafId = 0;
    const elapsed = now - lastFrame;
    lastFrame = now;
    quality.measure(elapsed);
    const seconds = Math.min(elapsed / 1000, 0.05);
    time += seconds;

    const target = readProgress();
    progress += (target - progress) * (1 - Math.exp(-DAMPING * seconds));
    if (Math.abs(target - progress) < 0.0004) progress = target;
    draw((now - bornAt) / 1000, seconds);

    // Nothing is drawn once the stage has left the screen.
    if (track.getBoundingClientRect().bottom > 0) {
      rafId = requestAnimationFrame(tick);
    }
  };
  const wake = () => {
    if (rafId !== 0) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  };
  const abort = new AbortController();
  const { signal } = abort;
  const look = ({ clientX, clientY }: PointerEvent) => {
    mouse = [clientX, clientY];
  };
  const lookAway = () => {
    mouse = NOWHERE;
  };
  const release = ({ pointerType }: PointerEvent) => {
    if (pointerType !== "mouse") lookAway();
  };
  window.addEventListener("scroll", wake, { passive: true, signal });
  window.addEventListener("pointermove", look, { passive: true, signal });
  window.addEventListener("pointerdown", look, { passive: true, signal });
  window.addEventListener("pointerup", release, { signal });
  window.addEventListener("pointercancel", release, { signal });
  document.documentElement.addEventListener("pointerleave", lookAway, { signal });
  for (const element of Object.values(canvas)) {
    element.addEventListener("webglcontextlost", onFailure, { signal });
  }

  const observer = new ResizeObserver(() => {
    if (
      stage.clientWidth === layout.width &&
      stage.clientHeight === layout.height
    ) {
      return;
    }
    measure();
    wake();
  });

  measure();
  progress = readProgress();
  observer.observe(stage);
  // The atom becomes the portrait once, when the page loads.
  bornAt = performance.now();
  wake();

  return {
    dispose() {
      abort.abort();
      observer.disconnect();
      if (rafId !== 0) cancelAnimationFrame(rafId);
      for (const renderer of renderers) renderer?.dispose();
      for (const element of [
        hero,
        about,
        aboutContent,
        headlineBox,
        photo,
        shade,
        canvas.cathedral,
      ]) {
        element.removeAttribute("style");
      }
    },
  };
}
