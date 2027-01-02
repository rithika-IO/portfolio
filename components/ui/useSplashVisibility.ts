"use client";

import { useSyncExternalStore, useCallback, useState } from "react";

const SESSION_KEY = "hasVisitedPortfolio";
const REVEALED_EVENT = "splash-revealed";

/** Calls back once the splash screen lets the page start, or right away without one. */
export function afterSplash(callback: () => void, signal: AbortSignal) {
  if (sessionStorage.getItem(SESSION_KEY) !== null) callback();
  else {
    window.addEventListener(REVEALED_EVENT, callback, { once: true, signal });
  }
}

export function useSplashVisibility() {
  const [dismissed, setDismissed] = useState(false);
  /** The page has started, while the splash screen is still in front of it. */
  const [revealed, setRevealed] = useState(false);

  // useSyncExternalStore is designed for reading from external (non-React) stores
  // in an SSR-safe way. It takes three arguments:
  //   1. subscribe: how to listen for changes (we never change externally, so a no-op)
  //   2. getSnapshot: read the value on the CLIENT
  //   3. getServerSnapshot: read the value on the SERVER
  // React guarantees the server snapshot is used for SSR and the initial hydration
  // render, then swaps to the client snapshot without a mismatch warning.
  const hasVisited = useSyncExternalStore(
    () => () => { },                                    // subscribe (no-op)
    () => sessionStorage.getItem(SESSION_KEY) !== null, // client snapshot
    () => true                                          // server snapshot: assume visited → no splash
  );

  const reveal = useCallback(() => {
    if (sessionStorage.getItem(SESSION_KEY) !== null) return;
    sessionStorage.setItem(SESSION_KEY, "true");
    setRevealed(true);
    window.dispatchEvent(new Event(REVEALED_EVENT));
  }, []);

  const dismiss = useCallback(() => {
    delete document.documentElement.dataset.splash;
    reveal();
    setDismissed(true);
  }, [reveal]);

  return {
    shouldShow: (!hasVisited || revealed) && !dismissed,
    reveal,
    dismiss,
  } as const;
}
