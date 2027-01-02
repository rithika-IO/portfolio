import type { Message } from "./prompt";
import { MAX_ANSWER } from "./rules";

/** Tried in this order. Both are in the free plan of Cloudflare Workers AI. */
const MODELS = [
  "@cf/google/gemma-4-26b-a4b-it",
  "@cf/zai-org/glm-4.7-flash",
] as const;
/** About four times as long as a normal answer. */
const MAX_TOKENS = 320;
const TIMEOUT_MS = 12_000;
/** Cloudflare's number for "the free amount of today is used up". */
const DAILY_LIMIT = 3036;

export class DailyLimitError extends Error {}

/** True when this server has a key. Without one the site hides the text box. */
export const canAsk = () =>
  Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);

interface Completion {
  choices?: { message?: { content?: string | null }; finish_reason?: string }[];
}

/** Plain text, also when the model forgets that it should not use Markdown. */
function clean(text: string, wasCutOff: boolean) {
  let answer = text
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/^\s*(?:#{1,6}|[-*•])\s+/gm, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s*\u2014\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
  if (wasCutOff || answer.length > MAX_ANSWER) {
    // Ends with the last whole sentence.
    const whole = answer.slice(0, MAX_ANSWER).match(/^[\s\S]*[.!?](?=\s|$)/);
    answer = whole?.[0] ?? "";
  }
  return answer;
}

async function askOne(
  model: (typeof MODELS)[number],
  messages: readonly Message[],
  signal: AbortSignal,
) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        max_completion_tokens: MAX_TOKENS,
        // Low, because facts should not be creative.
        temperature: 0.2,
        chat_template_kwargs: { enable_thinking: false },
      }),
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    },
  );
  if (!response.ok) {
    const details = (await response.text()).slice(0, 300);
    if (response.status === 429 && details.includes(String(DAILY_LIMIT))) {
      throw new DailyLimitError(details);
    }
    throw new Error(`${response.status} ${details}`);
  }
  const { choices } = (await response.json()) as Completion;
  const choice = choices?.[0];
  const answer = clean(
    choice?.message?.content ?? "",
    choice?.finish_reason === "length",
  );
  if (!answer) throw new Error("empty answer");
  return answer;
}

/** Asks the first model, and the next one when that fails. */
export async function askModel(messages: readonly Message[], signal: AbortSignal) {
  let problem: unknown;
  for (const model of MODELS) {
    try {
      return await askOne(model, messages, signal);
    } catch (error) {
      // The limit counts for all models together, and nobody waits any more
      // after the visitor has left.
      if (error instanceof DailyLimitError || signal.aborted) throw error;
      console.warn(`Ask: ${model} failed.`, error);
      problem = error;
    }
  }
  throw problem;
}
