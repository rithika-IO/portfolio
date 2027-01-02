import { askModel, canAsk, DailyLimitError } from "@/lib/ask/model";
import { buildMessages } from "@/lib/ask/prompt";
import { readAskRequest, type AskResponse } from "@/lib/ask/rules";

/** Seconds. Enough for both models, one after the other. */
export const maxDuration = 30;

/** Bytes. A question with its earlier ones always fits. */
const MAX_BODY = 12_000;

const reply = (body: AskResponse, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Browsers say which site a request comes from. Only this site may ask. */
function isFromThisSite(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  return origin !== null && URL.parse(origin)?.host === host;
}

async function readBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > MAX_BODY) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    // Could be anything. readAskRequest finds out.
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/**
 * Answers a question about Rithika from the facts of the site. The key stays on
 * the server. How often one visitor may ask is limited by a rule in the Vercel
 * firewall, before this code runs. Questions are never stored or logged.
 */
export async function POST(request: Request) {
  if (!isFromThisSite(request)) return reply({ problem: "invalid" }, 403);
  const asked = readAskRequest(await readBody(request));
  if (!asked) return reply({ problem: "invalid" }, 400);
  if (!canAsk()) return reply({ problem: "unavailable" }, 503);

  try {
    return reply({ answer: await askModel(buildMessages(asked), request.signal) });
  } catch (error) {
    const isLimit = error instanceof DailyLimitError;
    return reply({ problem: isLimit ? "limit" : "unavailable" }, 503);
  }
}
