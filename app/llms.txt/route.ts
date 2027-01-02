import { FACTS } from "@/lib/facts";

export const dynamic = "force-static";

export function GET() {
  return new Response(`${FACTS}\n`, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
}
