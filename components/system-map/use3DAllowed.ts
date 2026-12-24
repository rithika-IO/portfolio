import { useSyncExternalStore } from "react";

const MEDIA_QUERIES = [
  "(min-width: 1024px)",
  "(hover: hover) and (pointer: fine)",
  "(prefers-reduced-motion: no-preference)",
] as const;

let webgl2Available: boolean | undefined;

function hasWebGL2() {
  if (webgl2Available === undefined) {
    const context = document.createElement("canvas").getContext("webgl2");
    webgl2Available = context !== null;
    // Browsers cap the number of live contexts, so give this one back.
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl2Available;
}

function subscribe(onChange: () => void) {
  const lists = MEDIA_QUERIES.map((query) => window.matchMedia(query));
  lists.forEach((list) => list.addEventListener("change", onChange));
  return () =>
    lists.forEach((list) => list.removeEventListener("change", onChange));
}

export function is3DAllowed() {
  return (
    MEDIA_QUERIES.every((query) => window.matchMedia(query).matches) &&
    hasWebGL2()
  );
}

/** False on the server and during hydration, then the real answer. */
export function use3DAllowed() {
  return useSyncExternalStore(subscribe, is3DAllowed, () => false);
}
