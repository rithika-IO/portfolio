import type { AskRequest, AskResponse } from "@/lib/ask/rules";

const MESSAGES = {
  limit: "The AI has used its free answers for today.",
  often: "That was a lot of questions in a short time. Please wait a few minutes.",
  offline: "The question did not get through. Please check your connection and try again.",
  unavailable: "The AI does not answer right now.",
} as const;

export type Received = { answer: string } | { problem: string };

/** Sends a question to the server of this site. Only throws when it is stopped. */
export async function askServer(
  asked: AskRequest,
  signal: AbortSignal,
): Promise<Received> {
  let response: Response;
  try {
    response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(asked),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    return { problem: MESSAGES.offline };
  }
  // Comes from the firewall, before the code of the site runs.
  if (response.status === 429) return { problem: MESSAGES.often };
  try {
    const body = (await response.json()) as AskResponse;
    if ("answer" in body) return body;
    return { problem: MESSAGES[body.problem === "limit" ? "limit" : "unavailable"] };
  } catch (error) {
    if (signal.aborted) throw error;
    return { problem: MESSAGES.unavailable };
  }
}
