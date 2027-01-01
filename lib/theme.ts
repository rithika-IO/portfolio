import type { CSSProperties } from "react";

/**
 * Every colour on the site. The page, the 2D canvases and the 3D scenes all
 * read from here, so a colour is changed in exactly one place.
 *
 * The accents follow the light that hydrogen gives off: red, cyan and violet.
 */
export const PALETTE = {
  void: "#050506",
  panel: "#100E0C",
  bone: "#E9E1D2",
  muted: "#B9B0A0",
  brass: "#C79A4B",
  red: "#FF4B3E",
  cyan: "#4FE3F0",
  /** Lighter than the real violet line, so small text stays readable. */
  violet: "#937FFF",
  green: "#8FD08A",
} as const;

/** The colours used for labels, highlights and categories. */
export type Accent = "cyan" | "red" | "brass" | "bone" | "violet";

/** Extra shades that only the 3D scenes need. */
export const SCENE_COLORS = {
  ...PALETTE,
  ember: "#E8854A",
  brassLit: "#F2AD4D",
  steel: "#27241F",
  gridLine: "#2A2115",
  digitEmpty: "#1F1A14",
  treeOff: "#1D3336",
  neuronOff: "#22363A",
  neuronOn: "#C9FBFF",
  resultLow: "#3B1714",
} as const;

/** CSS variables for the root element. globals.css turns them into classes. */
export const THEME_VARIABLES = Object.fromEntries(
  Object.entries(PALETTE).map(([name, value]) => [`--${name}`, value]),
) as CSSProperties;
