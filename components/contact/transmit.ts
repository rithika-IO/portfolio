import type { Accent } from "@/lib/theme";

const TRANSMIT = "transmit";

/** Asks the transmitter in Contact to send something in a colour. */
export function transmit(from: Element, color: Accent) {
  from.dispatchEvent(
    new CustomEvent<Accent>(TRANSMIT, { bubbles: true, detail: color }),
  );
}

/** Calls back for every message sent inside of area. Returns how to stop. */
export function onTransmit(area: Element, callback: (color: Accent) => void) {
  const handle = (event: Event) =>
    callback((event as CustomEvent<Accent>).detail);
  area.addEventListener(TRANSMIT, handle);
  return () => area.removeEventListener(TRANSMIT, handle);
}
