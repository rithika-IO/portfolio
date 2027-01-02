import type { SubmitEvent } from "react";
import ArrowIcon from "@/components/ui/ArrowIcon";
import { LISTENER } from "@/content/lore";
import { MAX_QUESTION } from "@/lib/ask/rules";
import { GEAR } from "@/lib/logo";

interface AskFormProps {
  draft: string;
  onDraft: (draft: string) => void;
  onAsk: () => void;
  /** Turns the gear while an answer is on its way. */
  isWaiting: boolean;
}

/**
 * A slot for a question, like a piece of the gothic instruments on the page:
 * pointed on the left, with a gear on the right that sends it.
 */
export default function AskForm({ draft, onDraft, onAsk, isWaiting }: AskFormProps) {
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onAsk();
  };

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="ask" className="sr-only">
        Your question
      </label>
      <div className="group/ask relative flex h-16 items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1.5 right-8 left-0 flex text-brass transition-colors duration-300 group-focus-within/ask:text-bone"
        >
          {/* The pointed end. Two arcs, like the top of a window on its side. */}
          <svg
            viewBox="0 0 40 60"
            fill="none"
            stroke="currentColor"
            className="h-full w-10 shrink-0 overflow-visible"
          >
            <path d="M40 0.500A52 52 0 0 0 1 30A52 52 0 0 0 40 59.500" />
            <path d="M40 7A46 46 0 0 0 10 30A46 46 0 0 0 40 53" strokeWidth="1.800" strokeLinecap="round" strokeDasharray="0 5" opacity="0.8" />
            <circle cx="21" cy="30" r="2.800" fill="currentColor" stroke="none" />
            <circle cx="21" cy="30" r="5.500" opacity="0.6" />
          </svg>
          <span className="relative grow border-y border-current">
            <span className="plaque-dots absolute inset-x-0 top-1 h-[3px] bg-repeat-x opacity-80" />
            <span className="plaque-dots absolute inset-x-0 bottom-1 h-[3px] bg-repeat-x opacity-80" />
          </span>
        </div>
        <input
          id="ask"
          type="text"
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          maxLength={MAX_QUESTION}
          autoComplete="off"
          enterKeyHint="send"
          placeholder={LISTENER.placeholder}
          className="relative h-full min-w-0 grow bg-transparent pr-2 pl-10 font-serif text-base text-bone caret-cyan outline-none placeholder:text-muted max-sm:placeholder:text-[0.86rem] md:text-lg"
        />
        <button
          type="submit"
          aria-label="Send the question"
          className="group/gear relative flex size-16 shrink-0 items-center justify-center rounded-full bg-void text-2xl text-bone outline-none"
        >
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className={`absolute inset-0 size-full fill-red transition duration-500 ease-out group-hover/gear:rotate-30 group-hover/gear:fill-bone group-focus-visible/gear:rotate-30 group-focus-visible/gear:fill-bone motion-reduce:transition-none ${isWaiting ? "motion-safe:animate-[spin_3s_linear_infinite]" : ""}`}
          >
            <path d={GEAR} fillRule="evenodd" />
          </svg>
          <ArrowIcon direction="right" className="relative" />
        </button>
      </div>
    </form>
  );
}
