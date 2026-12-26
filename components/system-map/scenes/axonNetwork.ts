/**
 * Runs a network trained by axon in the browser. This is the same arithmetic
 * as the C++ engine: multiply by the weights, add the bias, keep what is above
 * zero, and do it once more for the ten answers.
 */

/** MNIST images are 28 by 28 pixels. */
export const SIDE = 28;
export const PIXELS = SIDE * SIDE;
export const NEURONS = 128;
export const ANSWERS = 10;
/** The digit itself fills at most this many pixels, as in MNIST. */
const DIGIT_SIDE = 20;
/** Samples per pixel and direction when a drawing is made smaller. */
const SAMPLES = 4;

const NETWORK_URL = "/axon-mnist.bin";

export interface TestDigit {
  /** Ink per pixel, 0..1. */
  image: Float32Array;
  label: number;
}

export interface Network {
  hiddenWeights: Int8Array;
  hiddenScale: number;
  hiddenBias: Float32Array;
  answerWeights: Int8Array;
  answerScale: number;
  answerBias: Float32Array;
  /** Images from the MNIST test set, which the network never trained on. */
  digits: readonly TestDigit[];
}

export interface Prediction {
  image: ArrayLike<number>;
  /** How strongly each hidden neuron responds. */
  neurons: ArrayLike<number>;
  /** Probability of each digit, 0..1. */
  chances: ArrayLike<number>;
}

/**
 * The file holds, in this order: two scales, both biases (all float32), both
 * weight matrices (int8) and the test digits with their labels (uint8).
 * Weights are stored as whole numbers from -127 to 127 times a scale, which
 * makes the file four times smaller than with float32.
 */
export function parseNetwork(buffer: ArrayBuffer): Network {
  const scales = new Float32Array(buffer, 0, 2);
  const hiddenBias = new Float32Array(buffer, 8, NEURONS);
  const answerBias = new Float32Array(buffer, 8 + 4 * NEURONS, ANSWERS);

  let offset = 8 + 4 * (NEURONS + ANSWERS);
  const hiddenWeights = new Int8Array(buffer, offset, PIXELS * NEURONS);
  offset += hiddenWeights.length;
  const answerWeights = new Int8Array(buffer, offset, NEURONS * ANSWERS);
  offset += answerWeights.length;

  const count = (buffer.byteLength - offset) / (PIXELS + 1);
  if (!Number.isInteger(count)) throw new Error("Unexpected network file size");
  const bytes = new Uint8Array(buffer, offset);
  const digits = Array.from({ length: count }, (_, index) => ({
    image: Float32Array.from(
      bytes.subarray(index * PIXELS, (index + 1) * PIXELS),
      (ink) => ink / 255,
    ),
    label: bytes[count * PIXELS + index],
  }));

  return {
    hiddenWeights,
    hiddenScale: scales[0],
    hiddenBias,
    answerWeights,
    answerScale: scales[1],
    answerBias,
    digits,
  };
}

let loading: Promise<Network> | null = null;

/** Downloads the network once, when somebody first needs it. */
export function loadNetwork() {
  loading ??= fetch(NETWORK_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`Network file: ${response.status}`);
      return response.arrayBuffer();
    })
    .then(parseNetwork)
    .catch((error: unknown) => {
      // Try again next time instead of remembering the failure.
      loading = null;
      throw error;
    });
  return loading;
}

function layer(
  input: ArrayLike<number>,
  weights: Int8Array,
  scale: number,
  bias: Float32Array,
) {
  const outputs = bias.length;
  const sums = new Float32Array(outputs);
  for (let i = 0; i < input.length; i++) {
    const value = input[i];
    if (value === 0) continue;
    for (let o = 0; o < outputs; o++) {
      sums[o] += value * weights[i * outputs + o];
    }
  }
  return sums.map((sum, o) => sum * scale + bias[o]);
}

export function predict(network: Network, image: ArrayLike<number>): Prediction {
  const neurons = layer(
    image,
    network.hiddenWeights,
    network.hiddenScale,
    network.hiddenBias,
  ).map((sum) => Math.max(sum, 0));
  const scores = layer(
    neurons,
    network.answerWeights,
    network.answerScale,
    network.answerBias,
  );
  // Softmax. Subtracting the highest score first keeps exp() from overflowing.
  const highest = Math.max(...scores);
  const powers = scores.map((score) => Math.exp(score - highest));
  const total = powers.reduce((sum, power) => sum + power, 0);
  return { image, neurons, chances: powers.map((power) => power / total) };
}

/** The digits from most to least likely. */
export function rank(chances: ArrayLike<number>) {
  return Array.from(chances, (chance, digit) => ({ digit, chance })).sort(
    (a, b) => b.chance - a.chance,
  );
}

/**
 * Turns a drawing into an image like the ones the network learned from: the
 * digit is scaled to 20 pixels and its ink is centred. Without this step a
 * small digit in a corner would look like nothing the network knows. Returns
 * null for an empty drawing.
 */
export function toDigitImage(ink: ArrayLike<number>, size: number) {
  let left = size;
  let right = -1;
  let top = size;
  let bottom = -1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (ink[y * size + x] < 0.1) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;

  const width = right - left + 1;
  const height = bottom - top + 1;
  /** Drawing pixels per image pixel. */
  const step = Math.max(width, height) / DIGIT_SIDE;
  const middleX = left + width / 2;
  const middleY = top + height / 2;

  const sample = (shiftX: number, shiftY: number) => {
    const image = new Float32Array(PIXELS);
    for (let i = 0; i < PIXELS * SAMPLES * SAMPLES; i++) {
      const row = Math.floor(i / (SIDE * SAMPLES));
      const column = i % (SIDE * SAMPLES);
      const x = Math.floor(
        middleX + ((column + 0.5) / SAMPLES - SIDE / 2 + shiftX) * step,
      );
      const y = Math.floor(
        middleY + ((row + 0.5) / SAMPLES - SIDE / 2 + shiftY) * step,
      );
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      image[
        Math.floor(row / SAMPLES) * SIDE + Math.floor(column / SAMPLES)
      ] += ink[y * size + x] / (SAMPLES * SAMPLES);
    }
    return image;
  };

  // MNIST puts the centre of the ink in the middle, not the centre of the box.
  let total = 0;
  let sumX = 0;
  let sumY = 0;
  sample(0, 0).forEach((value, index) => {
    total += value;
    sumX += value * ((index % SIDE) + 0.5);
    sumY += value * (Math.floor(index / SIDE) + 0.5);
  });
  return sample(sumX / total - SIDE / 2, sumY / total - SIDE / 2);
}
