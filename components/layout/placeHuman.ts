/** Height of the crown and of the head above the middle of the sculpture. */
const CROWN = 1.79;
export const HALO = 0.74;
/** How far below the middle the line on the cloak begins. */
const LINE = 0.56;
/** Narrow windows still show both shoulders. */
const MAX_SHARE = 1 / 2.3;
/** Free space between the words and the crown, in pixels. */
const GAP = 14;

/**
 * Puts the last human between the words of the footer and the line of the
 * story, so that line is always written on the back of its cloak.
 */
export function placeHuman(footer: Element) {
  const box = footer.getBoundingClientRect();
  const wordsEnd = footer.querySelector("[data-words]")?.getBoundingClientRect().bottom;
  const lineStart = footer.querySelector("[data-cloak]")?.getBoundingClientRect().top;
  const top = (wordsEnd ?? box.top) - box.top + GAP;
  const bottom = (lineStart ?? box.bottom) - box.top;
  const scale = Math.min((bottom - top) / (CROWN + LINE), box.width * MAX_SHARE);
  return { x: box.width / 2, y: bottom - LINE * scale, scale };
}
