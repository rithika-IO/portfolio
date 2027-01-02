/** What the browser and the server agree on. No secrets in here. */

/** Letters in one question. */
export const MAX_QUESTION = 300;
/** Earlier questions that come along, so "and what about that one?" works. */
export const MAX_EARLIER = 2;
/** Letters in an earlier answer that is sent back as context. */
export const MAX_ANSWER = 1200;

export interface Exchange {
  question: string;
  answer: string;
}

export interface AskRequest {
  question: string;
  /** Oldest first. */
  earlier: readonly Exchange[];
}

/** Why there is no answer. `limit` is the free amount of a whole day. */
export type AskProblem = "invalid" | "limit" | "unavailable";

export type AskResponse = { answer: string } | { problem: AskProblem };

const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.trim() !== "" && value.length <= max;

/** Checks what a visitor sent. Gives null when anything about it is wrong. */
export function readAskRequest(body: unknown): AskRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const { question, earlier = [] } = body as Record<string, unknown>;
  if (!isText(question, MAX_QUESTION)) return null;
  if (!Array.isArray(earlier) || earlier.length > MAX_EARLIER) return null;

  const exchanges: Exchange[] = [];
  for (const item of earlier as unknown[]) {
    if (typeof item !== "object" || item === null) return null;
    const exchange = item as Record<string, unknown>;
    if (!isText(exchange.question, MAX_QUESTION)) return null;
    if (!isText(exchange.answer, MAX_ANSWER)) return null;
    exchanges.push({ question: exchange.question, answer: exchange.answer });
  }
  return { question: question.trim(), earlier: exchanges };
}
