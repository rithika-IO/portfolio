/** Distances are divided by this, so most dots end up within 1 of the middle. */
const SCALE = 16;

/**
 * Random places for the electron of a hydrogen atom in its 3d (m = 0) state,
 * spread the way quantum mechanics says: the chance of a place is the square of
 * the wave function. In units of the Bohr radius that is
 * r^4 * exp(-2r / 3) * (3 cos² θ - 1)², times r² because a larger sphere has
 * more room.
 *
 * Gives four numbers per dot: x, y, z and the sign of the wave function there,
 * 1 for the two lobes and 0 for the ring around them.
 */
export function sampleOrbital(count: number, random = Math.random) {
  const dots = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    // r^6 * exp(-2r / 3) is a gamma distribution: a sum of 7 random waits.
    let radius = 0;
    for (let k = 0; k < 7; k++) radius -= 1.5 * Math.log(1 - random());

    // Keep a random angle as often as its chance allows. The highest is 4.
    let cosine: number;
    do cosine = random() * 2 - 1;
    while (random() * 4 > (3 * cosine ** 2 - 1) ** 2);

    const sine = Math.sqrt(1 - cosine ** 2);
    const turn = random() * Math.PI * 2;
    dots[i * 4] = (radius * sine * Math.cos(turn)) / SCALE;
    dots[i * 4 + 1] = (radius * cosine) / SCALE;
    dots[i * 4 + 2] = (radius * sine * Math.sin(turn)) / SCALE;
    dots[i * 4 + 3] = 3 * cosine ** 2 > 1 ? 1 : 0;
  }
  return dots;
}
