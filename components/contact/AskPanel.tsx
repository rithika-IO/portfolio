"use client";

import { useEffect, useRef, useState, type CSSProperties, type SubmitEvent } from "react";
import type { ReadyAnswer } from "@/content/answers";
import { MAX_EARLIER, MAX_QUESTION, type Exchange } from "@/lib/ask/rules";
import { askServer } from "./askServer";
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

/** What the answer window shows. */
type Message =
  | { kind: "ready"; index: number }
  | { kind: "waiting"; question: string }
  | { kind: "answer"; question: string; answer: string }
  | { kind: "problem"; question: string; problem: string };

interface AskPanelProps {
  answers: readonly ReadyAnswer[];
  /** False when the server has no key. Then only the dial is there. */
  hasAi: boolean;
  /** Where visitors can write when there is no answer. */
  emailHref: string;
  className?: string;
}

const LINK =
  "inline-block rounded-xs text-bone underline decoration-cyan/70 underline-offset-4 transition-colors hover:text-cyan focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone";

/**
 * Questions about Rithika on the dial of a receiver. Picking one moves the
 * needle there, makes the transmitter send, and brings the answer in. Visitors
 * can also type a question, which an AI answers from the facts of the site.
 */
export default function AskPanel({
  answers,
  hasAi,
  emailHref,
  className = "",
}: AskPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController>(null);
  const [message, setMessage] = useState<Message | null>(null);
  /** Counts the messages, so the same answer can come in again. */
  const [received, setReceived] = useState(0);
  const [draft, setDraft] = useState("");
  /** What the AI was asked before, so a question can refer to it. */
  const [earlier, setEarlier] = useState<readonly Exchange[]>([]);

  useEffect(() => () => requestRef.current?.abort(), []);

  const show = (next: Message) => {
    setMessage(next);
    setReceived((count) => count + 1);
  };
  const send = () => {
    requestRef.current?.abort();
    if (panelRef.current) transmit(panelRef.current, SIGNAL);
  };

  const pick = (index: number) => {
    send();
    show({ kind: "ready", index });
  };

  const ask = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = draft.trim();
    if (!question) return;
    send();
    const request = new AbortController();
    requestRef.current = request;
    show({ kind: "waiting", question });
    setDraft("");
    try {
      const result = await askServer({ question, earlier }, request.signal);
      if (request.signal.aborted) return;
      if ("answer" in result) {
        const { answer } = result;
        show({ kind: "answer", question, answer });
        setEarlier([...earlier, { question, answer }].slice(-MAX_EARLIER));
      } else {
        show({ kind: "problem", question, problem: result.problem });
        // Nobody should have to type it again.
        setDraft(question);
      }
    } catch {
      // Stopped, because another question was asked.
    }
  };

  const picked = message?.kind === "ready" ? message.index : null;
  const ready = picked === null ? null : answers[picked];
  const spoken = {
    ready: ready?.answer,
    waiting: "Waiting for an answer.",
    answer: message?.kind === "answer" ? message.answer : undefined,
    problem: message?.kind === "problem" ? message.problem : undefined,
  };

  return (
    // Without scripts nothing here could answer.
    <div ref={panelRef} className={`noscript:hidden ${className}`.trim()}>
      <h3 className="font-display text-2xl leading-none tracking-wide text-bone md:text-3xl">
        Ask about my work
      </h3>
      {/* Read out once and whole, not word by word. */}
      <p role="status" className="sr-only">
        {message && spoken[message.kind]}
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
                  onClick={() => pick(index)}
                  className={`flex h-12 w-full items-center rounded-xs pl-11 text-left text-base whitespace-nowrap transition-colors duration-200 hover:text-bone focus-visible:outline-2 focus-visible:outline-bone md:text-lg xl:pr-3 ${picked === index ? "text-bone" : "text-muted"}`}
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid border-t border-dashed border-bone/25 pt-5 text-base leading-relaxed text-bone/90 md:text-lg xl:border-t-0 xl:border-l xl:pt-2 xl:pl-8">
          {/* Every prepared answer takes up its room, so nothing below moves. */}
          {answers.map(({ question, answer, link }) => (
            <div key={question} aria-hidden="true" className="invisible col-start-1 row-start-1">
              <p>{answer}</p>
              <p className="mt-4">{link.label}</p>
            </div>
          ))}
          <div key={received} className="col-start-1 row-start-1 min-w-0 wrap-anywhere">
            {!message && (
              <p className="text-muted">
                Turn the dial to a question, and the answer comes in here.
              </p>
            )}
            {ready && (
              <>
                <p>
                  <ReceivedText text={ready.answer} />
                </p>
                <a
                  href={ready.link.href}
                  className={`received-link mt-4 ${LINK}`}
                  style={{ "--word": ready.answer.split(" ").length } as CSSProperties}
                >
                  {ready.link.label}
                </a>
              </>
            )}
            {message && message.kind !== "ready" && (
              <p className="mb-3 text-muted">{message.question}</p>
            )}
            {message?.kind === "waiting" && (
              <p aria-hidden="true" className="incoming h-7 w-48 text-cyan" />
            )}
            {message?.kind === "answer" && (
              <>
                <p>
                  <ReceivedText text={message.answer} />
                </p>
                <p
                  className="received-link mt-3 text-sm text-muted"
                  style={{ "--word": message.answer.split(" ").length } as CSSProperties}
                >
                  Written by an AI from the facts on this site. It can make mistakes.
                </p>
              </>
            )}
            {message?.kind === "problem" && (
              <>
                <p>{message.problem} The questions on the dial still work.</p>
                <a href={emailHref} className={`mt-4 ${LINK}`}>
                  Send an email instead
                </a>
              </>
            )}
          </div>
        </div>
      </div>

      {hasAi && (
        <form onSubmit={ask} className="mt-7">
          <label htmlFor="ask" className="block text-base text-bone md:text-lg">
            Or ask your own question
          </label>
          <div className="mt-2.5 flex border border-brass/60 transition-colors focus-within:border-brass focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-bone">
            <input
              id="ask"
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_QUESTION}
              autoComplete="off"
              enterKeyHint="send"
              placeholder="Has he worked with Redis?"
              aria-describedby="ask-note"
              className="h-13 min-w-0 grow bg-panel px-4 text-base text-bone outline-none placeholder:text-muted/80 md:text-lg"
            />
            <button
              type="submit"
              className="shrink-0 bg-red px-5 font-display text-lg tracking-wide text-void transition-colors hover:bg-bone focus-visible:bg-bone focus-visible:outline-none"
            >
              Send
            </button>
          </div>
          <p id="ask-note" className="mt-2.5 max-w-[58ch] text-sm leading-relaxed text-muted">
            An AI answers, and it runs at Cloudflare. Please leave out private details.
          </p>
        </form>
      )}
    </div>
  );
}
