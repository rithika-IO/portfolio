import type { Accent } from "@/lib/theme";

const TRANSMIT = "transmit";
const POWER = "power";

const send = <T>(from: Element, name: string, detail: T) =>
  from.dispatchEvent(new CustomEvent<T>(name, { bubbles: true, detail }));

function listen<T>(area: Element, name: string, callback: (detail: T) => void) {
  const handle = (event: Event) => callback((event as CustomEvent<T>).detail);
  area.addEventListener(name, handle);
  return () => area.removeEventListener(name, handle);
}

/** Asks the transmitter in Contact to send something in a colour. */
export const transmit = (from: Element, color: Accent) =>
  send(from, TRANSMIT, color);

/** Calls back for every message sent inside of area. Returns how to stop. */
export const onTransmit = (area: Element, callback: (color: Accent) => void) =>
  listen(area, TRANSMIT, callback);

/** Says what the transmitter sends right now, or null when it only listens. */
export const announcePower = (from: Element, color: Accent | null) =>
  send(from, POWER, color);

/** Calls back when the transmitter inside of area changes what it sends. */
export const onPower = (
  area: Element,
  callback: (color: Accent | null) => void,
) => listen(area, POWER, callback);
