"use client";

import { useRef, useState, type PointerEvent } from "react";
import { PALETTE } from "@/lib/theme";
import { axonDemo } from "./axonDemo";
import {
  loadNetwork,
  predict,
  rank,
  SIDE,
  toDigitImage,
  type Prediction,
} from "./axonNetwork";
import { showRunning } from "./showRunning";

/** Size of the pad in canvas pixels, and the width of the pen on it. */
const PAD = 168;
const PEN = 15;
const BUTTON =
  "rounded-lg px-3 py-1.5 font-display text-base tracking-wide transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone";

function percent(chance: number) {
  // Rounding to 100% would claim that the network is never wrong.
  return chance > 0.99 ? "over 99%" : `${Math.round(chance * 100)}%`;
}

function describe({ chances }: Prediction, label?: number) {
  const [first, second] = rank(chances);
  const answer = `It says ${first.digit}, ${percent(first.chance)} sure.`;
  if (label !== undefined) {
    return first.digit === label
      ? `${answer} That is right.`
      : `${answer} That is wrong, the test set says ${label}.`;
  }
  return first.chance < 0.8
    ? `${answer} Its second guess is ${second.digit}.`
    : answer;
}

/** A pad to draw a digit on. The trained network reads it in the browser. */
export default function AxonControls() {
  const padRef = useRef<HTMLCanvasElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const nextDigit = useRef(0);
  const [status, setStatus] = useState(
    "Draw a digit from 0 to 9. The network that axon trained reads it, here in your browser.",
  );

  const context = () =>
    padRef.current?.getContext("2d", { willReadFrequently: true }) ?? null;

  const handleFailure = () =>
    setStatus("The network could not be downloaded. Please try again.");

  const pointOf = ({ clientX, clientY }: PointerEvent<HTMLCanvasElement>) => {
    const box = padRef.current?.getBoundingClientRect();
    if (!box) return null;
    return {
      x: ((clientX - box.left) / box.width) * PAD,
      y: ((clientY - box.top) / box.height) * PAD,
    };
  };

  const drawTo = (event: PointerEvent<HTMLCanvasElement>) => {
    const pen = context();
    const point = pointOf(event);
    if (!pen || !point) return;
    const from = lastPoint.current ?? point;
    pen.lineCap = "round";
    pen.lineWidth = PEN;
    pen.strokeStyle = PALETTE.bone;
    pen.beginPath();
    pen.moveTo(from.x, from.y);
    pen.lineTo(point.x, point.y);
    pen.stroke();
    lastPoint.current = point;
  };

  const handleDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // Start the download now, so the answer is there after the first stroke.
    loadNetwork().catch(handleFailure);
    drawTo(event);
  };

  const handleMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (lastPoint.current) drawTo(event);
  };

  const handleUp = async () => {
    const pad = padRef.current;
    const pen = context();
    if (!lastPoint.current || !pad || !pen) return;
    lastPoint.current = null;
    showRunning(pad);
    try {
      const network = await loadNetwork();
      const { data } = pen.getImageData(0, 0, PAD, PAD);
      const ink = Float32Array.from(
        { length: PAD * PAD },
        (_, index) => data[index * 4 + 3] / 255,
      );
      const image = toDigitImage(ink, PAD);
      if (!image) return;
      const prediction = predict(network, image);
      axonDemo.publish(prediction);
      setStatus(describe(prediction));
    } catch {
      handleFailure();
    }
  };

  const clear = () => context()?.clearRect(0, 0, PAD, PAD);

  /** Also the way to use the network without a pointer. */
  const showTestDigit = async () => {
    const pad = padRef.current;
    if (!pad) return;
    showRunning(pad);
    try {
      const network = await loadNetwork();
      const { image, label } =
        network.digits[nextDigit.current % network.digits.length];
      nextDigit.current += 1;

      const pen = context();
      if (pen) {
        clear();
        const cell = PAD / SIDE;
        pen.fillStyle = PALETTE.bone;
        image.forEach((value, index) => {
          pen.globalAlpha = value;
          pen.fillRect(
            (index % SIDE) * cell,
            Math.floor(index / SIDE) * cell,
            cell,
            cell,
          );
        });
        pen.globalAlpha = 1;
      }
      const prediction = predict(network, image);
      axonDemo.publish(prediction);
      setStatus(describe(prediction, label));
    } catch {
      handleFailure();
    }
  };

  return (
    <div className="mt-6 flex gap-5 border-t border-dashed border-bone/25 pt-5">
      <canvas
        ref={padRef}
        width={PAD}
        height={PAD}
        aria-label="Pad to draw a digit on"
        role="img"
        data-cursor="Draw"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        className="size-36 shrink-0 touch-none rounded-lg border border-bone/40 bg-panel select-none"
      />
      <div className="min-w-0">
        <p
          aria-live="polite"
          className="min-h-[5.5rem] text-sm leading-relaxed text-bone/80"
        >
          {status}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={showTestDigit}
            className={`${BUTTON} bg-red text-void`}
          >
            Show a test digit
          </button>
          <button
            type="button"
            onClick={clear}
            className={`${BUTTON} bg-bone/15 text-bone`}
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
