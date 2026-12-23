/**
 * Card geometry as fractions of the map width. The DOM card and the camera
 * offset both read these, so the scene always sits in the space the card
 * leaves free. Keep this file free of three.js imports: it is part of the
 * main bundle.
 */
export const CARD_LEFT = 0.03;
export const CARD_WIDTH = 0.36;
export const CARD_RIGHT = CARD_LEFT + CARD_WIDTH;

/** Size of one square of the paper grid, in CSS pixels. Same as the hero. */
export const GRID_PX = 48;

/** Height covered by the fixed navbar, in CSS pixels. */
export const NAVBAR_PX = 73;
