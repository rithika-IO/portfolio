/** Written by scripts/portrait-dots.py, which also explains the format. */
const SOURCE = "/portrait-dots.bin";
const BYTES = 6;

/** Width and height of public/portrait-bust.webp. */
export const PORTRAIT = { src: "/portrait-bust.webp", width: 770, height: 840 };

export interface PortraitDots {
  count: number;
  /** x and y in the photo (0..1), brightness, and a random number. */
  home: Float32Array;
  /** 1 on a left edge, 0.5 in between and 0 on a right edge. */
  edge: Float32Array;
}

export async function loadPortraitDots(
  signal: AbortSignal,
): Promise<PortraitDots> {
  const response = await fetch(SOURCE, { signal });
  if (!response.ok) throw new Error(`Portrait dots: ${response.status}`);
  const bytes = new DataView(await response.arrayBuffer());
  const count = Math.floor(bytes.byteLength / BYTES);

  const home = new Float32Array(count * 4);
  const edge = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const at = i * BYTES;
    home[i * 4] = bytes.getUint16(at, true) / 65535;
    home[i * 4 + 1] = bytes.getUint16(at + 2, true) / 65535;
    home[i * 4 + 2] = bytes.getUint8(at + 4) / 255;
    home[i * 4 + 3] = Math.random();
    edge[i * 4] = bytes.getUint8(at + 5) / 255;
  }
  return { count, home, edge };
}
