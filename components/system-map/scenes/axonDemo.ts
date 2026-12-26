import { FIRST_CHANCES, FIRST_IMAGE, FIRST_NEURONS } from "./axonData";
import type { Prediction } from "./axonNetwork";
import { createDemoStore } from "./demoStore";

/** What the network last looked at. */
export const axonDemo = createDemoStore<Prediction, never>({
  image: FIRST_IMAGE.map((ink) => ink / 255),
  neurons: FIRST_NEURONS,
  chances: FIRST_CHANCES,
});
