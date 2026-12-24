import * as THREE from "three";
import { COLORS } from "./kit";

const FONT_PX = 128;
const LINE_HEIGHT = 0.95;
const PADDING_PX = 8;

/** Resolves next/font's generated family name once the font can be drawn. */
export async function loadDisplayFont() {
  const family = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-bebas")
    .trim();
  // Nothing on screen may have asked for the font yet, so ask for it here. Only
  // the first family: the list also names next/font's local Arial fallback,
  // which rejects the whole load on machines without Arial.
  const [displayFont] = family.split(",");
  await document.fonts.load(`${FONT_PX}px ${displayFont}`);
  await document.fonts.ready;
  return family;
}

export interface LabelTexture {
  texture: THREE.CanvasTexture;
  /** Texture size as multiples of the font size. */
  width: number;
  height: number;
}

export function createLabelTexture(
  text: string,
  family: string,
  align: "left" | "center",
): LabelTexture {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");

  const lines = text.split("\n");
  const font = `${FONT_PX}px ${family}`;
  context.font = font;
  const textWidth = Math.max(
    ...lines.map((line) => context.measureText(line).width),
  );
  canvas.width = Math.ceil(textWidth) + PADDING_PX * 2;
  canvas.height =
    Math.ceil(lines.length * FONT_PX * LINE_HEIGHT) + PADDING_PX * 2;

  // Resizing a canvas resets its state, so the font is set again.
  context.font = font;
  context.fillStyle = COLORS.cream;
  context.textAlign = align;
  context.textBaseline = "middle";
  const x = align === "left" ? PADDING_PX : canvas.width / 2;
  lines.forEach((line, index) => {
    const y = PADDING_PX + (index + 0.5) * FONT_PX * LINE_HEIGHT;
    context.fillText(line, x, y);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return {
    texture,
    width: canvas.width / FONT_PX,
    height: canvas.height / FONT_PX,
  };
}
