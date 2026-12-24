import { createDemoStore } from "./demoStore";

/** The race on show, as an index in RACES. */
export const f1Demo = createDemoStore<{ race: number }, never>({ race: 0 });
