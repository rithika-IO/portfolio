"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { ReadyAnswer } from "@/content/answers";
import { MAX_EARLIER } from "@/lib/ask/rules";
import { GEAR } from "@/lib/logo";
import { askServer } from "./askServer";
import type { Message } from "./HelperMessage";
import HelperPanel from "./HelperPanel";
import { onOpenHelper } from "./openHelper";

/** Part of the first screen to scroll before the button shows up on a phone. */
const PAST_START = 0.4;

function onScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

interface HelperProps {
  answers: readonly ReadyAnswer[];
  /** False when the server has no key. Then only the ready questions are there. */
  hasAi: boolean;
  /** Where visitors can write when there is no answer. */
  emailHref: string;
}

/**
 * The button in the corner, and the panel that it opens. Rithika answers the
 * ready questions in his own words. An AI answers everything else from the
 * facts of the site. The conversation stays until the page is closed.
 */
export default function Helper({ answers, hasAi, emailHref }: HelperProps) {
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const requestRef = useRef<AbortController>(null);
  const nextId = useRef(0);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<readonly Message[]>([]);
  const [draft, setDraft] = useState("");
  // The first screen of a phone has no free corner.
  const isPastStart = useSyncExternalStore(
    onScroll,
    () => window.scrollY > window.innerHeight * PAST_START,
    () => false,
  );

  useEffect(() => onOpenHelper(() => setIsOpen(true)), []);
  useEffect(() => () => requestRef.current?.abort(), []);

  const close = () => {
    setIsOpen(false);
    setMessages((all) => all.map((message) => ({ ...message, isNew: false })));
    buttonRef.current?.focus({ preventScroll: true });
  };

  const add = (question: string, reply: Message["reply"]) => {
    const id = nextId.current++;
    setMessages((all) => [
      ...all.map((message) => ({ ...message, isNew: false })),
      { id, question, reply, isNew: true },
    ]);
    return id;
  };

  const pick = ({ question, answer, link }: ReadyAnswer) =>
    add(question, { from: "rithika", answer, link });

  const ask = async () => {
    const question = draft.trim();
    const isWaiting = messages.some(({ reply }) => reply.from === "nobody yet");
    if (!question || isWaiting) return;

    // What the AI said before, so a question can refer to it.
    const earlier = messages
      .flatMap(({ question, reply }) =>
        reply.from === "ai" ? [{ question, answer: reply.answer }] : [],
      )
      .slice(-MAX_EARLIER);
    const id = add(question, { from: "nobody yet" });
    setDraft("");
    const request = new AbortController();
    requestRef.current = request;
    try {
      const result = await askServer({ question, earlier }, request.signal);
      const reply: Message["reply"] =
        "answer" in result
          ? { from: "ai", answer: result.answer }
          : { from: "problem", problem: result.problem };
      setMessages((all) =>
        all.map((message) => (message.id === id ? { ...message, reply } : message)),
      );
      // Nobody should have to type it again.
      if (reply.from === "problem") setDraft((current) => current || question);
    } catch {
      // Stopped, because the page is closing.
    }
  };

  return (
    <div
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) close();
      }}
      className="noscript:hidden"
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={isOpen ? "Close the questions" : "Ask about Rithika"}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        className={`group/helper fixed right-8 bottom-4 z-45 size-16 rounded-full text-bone outline-none transition duration-300 lg:right-14 lg:bottom-6 lg:size-18 ${isPastStart || isOpen ? "" : "max-md:invisible max-md:translate-y-6 max-md:opacity-0"}`}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full overflow-visible">
          <circle cx="50" cy="50" r="46" className="fill-void" />
          <path
            d={GEAR}
            fillRule="evenodd"
            className={`origin-center fill-brass transition duration-700 ease-out group-hover/helper:rotate-45 group-hover/helper:fill-red group-focus-visible/helper:rotate-45 group-focus-visible/helper:fill-bone motion-reduce:transition-none ${isOpen ? "rotate-90" : ""}`}
          />
          <circle cx="50" cy="50" r="34" fill="none" className="stroke-brass" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0 5.340" />
          <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {isOpen ? (
              <path d="M40 40L60 60M60 40L40 60" />
            ) : (
              <>
                {/* A speech bubble with the top of a gothic window. */}
                <path d="M32 61V47C32 39 40 34 50 27C60 34 68 39 68 47V61H49L40 70V61Z" />
                <path d="M41.500 50H41.600M50 50H50.100M58.500 50H58.600" strokeWidth="5" />
              </>
            )}
          </g>
        </svg>
      </button>

      {isOpen && (
        <HelperPanel
          id={panelId}
          answers={answers}
          hasAi={hasAi}
          emailHref={emailHref}
          messages={messages}
          draft={draft}
          onDraft={setDraft}
          onPick={pick}
          onAsk={ask}
          onClose={close}
        />
      )}
    </div>
  );
}
