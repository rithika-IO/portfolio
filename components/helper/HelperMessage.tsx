import type { CSSProperties } from "react";
import type { ReadyAnswer } from "@/content/answers";

/** One question of the visitor, and what came back. */
export interface Message {
  id: number;
  question: string;
  reply:
    | { from: "nobody yet" }
    | { from: "rithika"; answer: string; link: ReadyAnswer["link"] }
    | { from: "ai"; answer: string }
    | { from: "problem"; problem: string };
  /** Only a new answer comes in word by word. */
  isNew: boolean;
}

const LINK =
  "mt-2.5 inline-block rounded-xs text-bone underline decoration-cyan/70 underline-offset-4 transition-colors hover:text-cyan focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone";

/** Text that comes in word by word, each one first as a row of dots. */
function ReceivedText({ text }: { text: string }) {
  return text.split(" ").map((word, index) => (
    <span key={index}>
      <span className="received-word" style={{ "--word": index } as CSSProperties}>
        {word}
      </span>{" "}
    </span>
  ));
}

export default function HelperMessage({
  message: { question, reply, isNew },
  emailHref,
  onLeave,
}: {
  message: Message;
  emailHref: string;
  /** Called when a link goes to another place on the page. */
  onLeave: () => void;
}) {
  return (
    <>
      <p className="border-l-3 border-red pl-3.5 text-bone">{question}</p>
      <div className="mt-3 pl-4 text-bone/90">
        {reply.from === "nobody yet" && (
          <p aria-hidden="true" className="incoming h-7 w-40 text-cyan" />
        )}
        {(reply.from === "rithika" || reply.from === "ai") && (
          <>
            <p className="mb-1 font-display text-base leading-none tracking-wide text-brass">
              {reply.from === "ai" ? "The listener" : "Rithika, in his own words"}
            </p>
            <p>{isNew ? <ReceivedText text={reply.answer} /> : reply.answer}</p>
          </>
        )}
        {reply.from === "rithika" && (
          <a href={reply.link.href} onClick={onLeave} className={LINK}>
            {reply.link.label}
          </a>
        )}
        {reply.from === "problem" && (
          <>
            <p>{reply.problem} The ready questions above still work.</p>
            <a href={emailHref} className={LINK}>
              Send an email instead
            </a>
          </>
        )}
      </div>
    </>
  );
}
