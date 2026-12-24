import { useSyncExternalStore } from "react";

/**
 * Connects the button on a card (normal HTML) with the simulation inside the
 * canvas. The two live in different React trees, so they share a small store.
 * No three.js imports: the cards are part of the main bundle.
 */
export function createDemoStore<Event, Request extends string>(idle: Event) {
  let current = idle;
  let request: Request | null = null;
  const listeners = new Set<() => void>();

  const publish = (event: Event) => {
    current = event;
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    publish,
    /** Asks the simulation to do something as soon as it can. */
    ask(next: Request) {
      request = next;
    },
    /** What the visitor asked for, until the simulation calls done(). */
    asked: () => request,
    done() {
      request = null;
    },
    reset() {
      request = null;
      publish(idle);
    },
    useEvent: () =>
      useSyncExternalStore(
        subscribe,
        () => current,
        () => idle,
      ),
  };
}
