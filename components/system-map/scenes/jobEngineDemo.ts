import { useSyncExternalStore } from "react";
import type { CrashEvent } from "./jobSimulation";

/**
 * Connects the button on the card (normal HTML) with the simulation inside
 * the canvas. The two live in different React trees, so they share this small
 * store. No three.js imports: the card is part of the main bundle.
 */
export type DemoEvent = CrashEvent | { phase: "idle" } | { phase: "waiting" };

let current: DemoEvent = { phase: "idle" };
let isCrashRequested = false;
const listeners = new Set<() => void>();

const IDLE: DemoEvent = current;

export function publishDemoEvent(event: DemoEvent) {
  current = event;
  listeners.forEach((listener) => listener());
}

export function requestCrash() {
  isCrashRequested = true;
  publishDemoEvent({ phase: "waiting" });
}

/** Called by the simulation every frame until the crash has happened. */
export function hasCrashRequest() {
  return isCrashRequested;
}

export function clearCrashRequest() {
  isCrashRequested = false;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDemoEvent() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => IDLE,
  );
}
