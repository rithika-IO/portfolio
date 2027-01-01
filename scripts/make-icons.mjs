/**
 * Makes every icon from lib/logo.ts and lib/theme.ts: app/icon.svg,
 * app/apple-icon.png, app/favicon.ico, public/cursor.svg and public/cursor.png.
 *
 * Run it from the root of the project: node scripts/make-icons.mjs
 * It imports TypeScript directly, which needs Node 22.18 or newer. sharp is
 * already installed, because Next.js uses it for images.
 */
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
import {
  GEAR,
  GEAR_LIGHT,
  LETTERS,
  LETTERS_HEIGHT,
  LETTERS_TOP,
  LETTER_WIDTH,
} from "../lib/logo.ts";
import { PALETTE } from "../lib/theme.ts";

const { void: dark, bone, red, cyan } = PALETTE;

/** Corner is the roundness of the dark tile, and zoom the size of the logo. */
function logo({ corner, zoom = 1 }) {
  const stops = GEAR_LIGHT.map(
    ({ at, color }) => `<stop offset="${at}" stop-color="${PALETTE[color]}"/>`,
  ).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="l" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">${stops}</linearGradient><clipPath id="c"><rect y="${LETTERS_TOP}" width="100" height="${LETTERS_HEIGHT}"/></clipPath></defs><rect width="100" height="100" rx="${corner}" fill="${dark}"/><g transform="translate(50 50) scale(${zoom}) translate(-50 -50)"><path fill="url(#l)" fill-rule="evenodd" d="${GEAR}"/><g clip-path="url(#c)"><path fill="none" stroke="${bone}" stroke-width="${LETTER_WIDTH}" stroke-miterlimit="8" d="${LETTERS}"/></g></g></svg>\n`;
}

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 72 * (size / 100) * 4 })
    .resize(size, size)
    .png()
    .toBuffer();

/** An ICO file is a short list of sizes, followed by one PNG for each. */
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const entry = 6 + index * 16;
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map(({ data }) => data)]);
}

const icon = logo({ corner: 22, zoom: 0.94 });
await writeFile("app/icon.svg", icon);
// iOS rounds the corners itself.
await writeFile("app/apple-icon.png", await png(logo({ corner: 0, zoom: 0.84 }), 180));
const sizes = [16, 32, 48];
const images = await Promise.all(
  sizes.map(async (size) => ({ size, data: await png(icon, size) })),
);
await writeFile("app/favicon.ico", ico(images));

// The pointer: dark metal with the same light as the gear.
const arrow = "M3 3l18 8-8 3-3 8z";
const cursor = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><path d="${arrow}" fill="${dark}" stroke="${dark}" stroke-width="4.4" stroke-linejoin="round"/><path d="${arrow}" fill="${bone}" stroke="${bone}" stroke-width="2" stroke-linejoin="round"/><path d="M3.6 3.6L13 14 10 20.6z" fill="${red}"/><path d="M3.6 3.6L20 11 13 14z" fill="${cyan}"/></svg>\n`;
await writeFile("public/cursor.svg", cursor);
await sharp(Buffer.from(cursor)).png().toFile("public/cursor.png");
