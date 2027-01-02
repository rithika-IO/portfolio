"use client";

import { useRef, useState, type CSSProperties } from "react";
import type { ReadyAnswer } from "@/content/answers";
import { transmit } from "./transmit";

/** Sent in the colour that the answer arrives in. */
const SIGNAL = "cyan";

/** Text that comes in word by word, each one first as a row of dots. */
function ReceivedText({ text }: { text: string }) {
  return text.split(" ").map((word, index) => (
    <span key={index}>
      <span
        className="received-word"
        style={{ "--word": index } as CSSProperties}
      >
        {word}
      </span>{" "}
    </span>
  ));
}

/**
 * Questions about Rithika on the dial of a receiver. Picking one moves the
 * needle there, makes the transmitter send, and brings the answer in.
 */
export default function AskPanel({
  answers,
  className = "",
}: {
  answers: readonly ReadyAnswer[];
  className?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<number | null>(null);
  /** Counts the questions, so asking the same one again receives it again. */
  const [asked, setAsked] = useState(0);
  const current = picked === null ? null : answers[picked];

  const ask = (index: number) => {
    setPicked(index);
    setAsked((count) => count + 1);
    if (panelRef.current) transmit(panelRef.current, SIGNAL);
  };

  return (
    // Without scripts nothing here could answer.
    <div ref={panelRef} className={`noscript:hidden ${className}`.trim()}>
      <h3 className="font-display text-2xl leading-none tracking-wide text-bone md:text-3xl">
        Ask about my work
      </h3>
      {/* Read out once and whole, not word by word. */}
      <p role="status" className="sr-only">
        {current?.answer}
      </p>
      <div className="mt-5 grid gap-x-10 gap-y-6 xl:grid-cols-[auto_1fr]">
        <div className="relative">
          <span aria-hidden="true" className="dial absolute inset-y-0 left-0 w-5" />
          <span
            aria-hidden="true"
            className="absolute top-0 left-0 flex h-12 w-7 items-center transition duration-500 ease-out motion-reduce:transition-none"
            style={{
              transform: `translateY(${(picked ?? 0) * 100}%)`,
              opacity: picked === null ? 0 : 1,
            }}
          >
            <span className="h-0.75 w-full rounded-full bg-red" />
          </span>
          <ul>
            {answers.map(({ question }, index) => (
              <li key={question}>
                <button
                  type="button"
                  aria-pressed={picked === index}
                  onClick={() => ask(index)}
                  className={`flex h-12 w-full items-center rounded-xs pl-11 text-left text-base whitespace-nowrap transition-colors duration-200 hover:text-bone focus-visible:outline-2 focus-visible:outline-bone md:text-lg xl:pr-3 ${picked === index ? "text-bone" : "text-muted"}`}
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid border-t border-dashed border-bone/25 pt-5 text-base leading-relaxed text-bone/90 md:text-lg xl:border-t-0 xl:border-l xl:pt-2 xl:pl-8">
          {/* Every answer takes up its room, so nothing below ever moves. */}
          {answers.map(({ question, answer, link }) => (
            <div key={question} aria-hidden="true" className="invisible col-start-1 row-start-1">
              <p>{answer}</p>
              <p className="mt-4">{link.label}</p>
            </div>
          ))}
          <div key={asked} className="col-start-1 row-start-1">
            {current ? (
              <>
                <p>
                  <ReceivedText text={current.answer} />
                </p>
                <a
                  href={current.link.href}
                  className="received-link mt-4 inline-block rounded-xs text-bone underline decoration-cyan/70 underline-offset-4 transition-colors hover:text-cyan focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone"
                  style={{ "--word": current.answer.split(" ").length } as CSSProperties}
                >
                  {current.link.label}
                </a>
              </>
            ) : (
              <p className="text-muted">
                Turn the dial to a question, and the answer comes in here.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
