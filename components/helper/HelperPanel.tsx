import { useEffect, useRef } from "react";
import ArrowIcon from "@/components/ui/ArrowIcon";
import LoreLine from "@/components/ui/LoreLine";
import { PlaqueFrame } from "@/components/ui/Plaque";
import Tracery from "@/components/ui/Tracery";
import type { ReadyAnswer } from "@/content/answers";
import { LORE } from "@/content/lore";
import AskForm from "./AskForm";
import HelperMessage, { type Message } from "./HelperMessage";
import HelperStatue from "./HelperStatue";

interface HelperPanelProps {
  id: string;
  answers: readonly ReadyAnswer[];
  hasAi: boolean;
  emailHref: string;
  messages: readonly Message[];
  draft: string;
  onDraft: (draft: string) => void;
  onPick: (answer: ReadyAnswer) => void;
  onAsk: () => void;
  onClose: () => void;
}

/** What a screen reader says when something comes in, once and whole. */
function readOut({ reply }: Message) {
  if (reply.from === "nobody yet") return "Waiting for an answer.";
  return reply.from === "problem" ? reply.problem : reply.answer;
}

/** The listener and its conversation, in the frame of a plaque. */
export default function HelperPanel({
  id,
  answers,
  hasAi,
  emailHref,
  messages,
  draft,
  onDraft,
  onPick,
  onAsk,
  onClose,
}: HelperPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<HTMLLIElement>(null);
  const last = messages.at(-1);
  const isWaiting = messages.some(({ reply }) => reply.from === "nobody yet");

  useEffect(() => {
    // On a touch screen this would push the keyboard up right away.
    const canType = window.matchMedia("(pointer: fine)").matches;
    const input = panelRef.current?.querySelector("input");
    (canType && input ? input : panelRef.current)?.focus({ preventScroll: true });
  }, []);

  // Puts the newest question at the top, so its answer is read from the start.
  useEffect(() => {
    const thread = threadRef.current;
    const item = lastRef.current;
    if (!thread || !item) return;
    thread.scrollTo({ top: item.offsetTop - 20 });
  }, [messages]);

  return (
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
      className="helper-panel fixed inset-x-3 bottom-23 z-45 flex h-[min(37rem,calc(100svh-14.5rem))] flex-col outline-none sm:right-12 sm:left-auto sm:w-104 lg:right-14 lg:bottom-27"
    >
      <PlaqueFrame />
      <div className="relative mx-3 h-25 shrink-0 border-b border-dashed border-brass/50">
        <div className="absolute inset-x-5 bottom-0 overflow-hidden opacity-30">
          <Tracery id="helper-arches" />
        </div>
        <LoreLine as="h2" className="absolute bottom-5 left-5 w-[7ch] text-[2rem]! leading-[0.95]!">
          <span id={`${id}-title`}>{LORE.helper}</span>
        </LoreLine>
        {/* Looks out over the top of the frame. */}
        <HelperStatue isThinking={isWaiting} className="absolute right-1 bottom-0 h-41 w-52" />
      </div>

      <p role="status" className="sr-only">
        {last && readOut(last)}
      </p>
      <div
        ref={threadRef}
        className={`relative mx-3 min-h-0 grow overflow-y-auto overscroll-contain px-5 py-5 text-base leading-relaxed ${hasAi ? "" : "mb-4"}`}
      >
        <p className="text-bone">
          {hasAi
            ? "Pick a question and Rithika answers in his own words, or ask me anything else about his work."
            : "Pick a question and Rithika answers in his own words."}
        </p>
        <ul className="mt-4 border-t border-dashed border-bone/25">
          {answers.map((answer) => (
            <li key={answer.question} className="border-b border-dashed border-bone/25">
              <button
                type="button"
                onClick={() => onPick(answer)}
                className="group/row flex w-full items-center justify-between gap-4 rounded-xs py-2.5 text-left text-bone/90 transition-colors hover:text-brass focus-visible:text-brass focus-visible:outline-2 focus-visible:outline-bone"
              >
                {answer.question}
                <ArrowIcon direction="right" className="shrink-0 text-brass transition-transform group-hover/row:translate-x-1" />
              </button>
            </li>
          ))}
        </ul>
        <ol>
          {messages.map((message) => (
            <li key={message.id} ref={message === last ? lastRef : undefined} className="mt-7">
              <HelperMessage message={message} emailHref={emailHref} onLeave={onClose} />
            </li>
          ))}
        </ol>
      </div>

      {hasAi && (
        <div className="relative mx-3 mb-4 shrink-0 border-t border-dashed border-brass/50 px-4 pt-3.5">
          <AskForm draft={draft} onDraft={onDraft} onAsk={onAsk} isWaiting={isWaiting} />
          <p className="mt-2 pl-1 text-sm text-muted">The listener is an AI, so it can be wrong.</p>
        </div>
      )}
    </div>
  );
}
