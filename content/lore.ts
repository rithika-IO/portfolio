/**
 * The story around the facts: someone in the far future finds the record of an
 * early engineer. Everything in this file is made up, apart from the scale.
 */

/** One short line in old lettering for every section. */
export const LORE = {
  about: "In the beginning, one atom",
  skills: "The makers had a finger for every craft",
  projects: "Their machines still run",
  /** On the plaques of the machines, in order. */
  machines: [
    "The first machine",
    "The second machine",
    "The third machine",
    "The fourth machine",
    "The last machine",
  ],
  tests: "One lamp for every test",
  gallery: "What we became",
  contact: "The listener is waiting",
  helper: "Ask the listener",
  ending: "So ends the record of an early engineer",
} as const;

/**
 * Where the page is on the Kardashev scale, which measures a civilization by
 * the energy it uses: 1 is a planet, 2 a star and 3 a galaxy. Humanity is at
 * about 0.73 today. The type rises evenly from one section to the next.
 */
export const SCALE_START = 0.73;
export const SCALE_END = 3;
export const SCALE_STOPS: readonly { id: string; type: number }[] = [
  { id: "skills", type: 1 },
  { id: "tests", type: 2 },
  { id: "gallery", type: 2.2 },
  { id: "education", type: 2.4 },
  { id: "contact", type: 2.7 },
];

export const GALLERY = {
  title: "All of them were us",
  intro:
    "The rest of this page is true. These six are imagined. The scale on the right edge is real: it measures a civilization by the energy it uses, first a planet, then a star, then a galaxy.",
  /** In the order of GALLERY in scripts/statues.py. */
  figures: [
    { name: "Human", type: "Type 0.73", text: "Made tools, then tools that think." },
    { name: "The Deep Minds", type: "Type 1.0", text: "One brain for a whole city. It needs a brace." },
    { name: "The Drifters", type: "Type 1.5", text: "Grew up without weight or daylight." },
    { name: "The Sealed", type: "Type 2.0", text: "Closed their faces to live beside a star." },
    { name: "The Choir", type: "Type 2.5", text: "Many mouths, one message." },
    { name: "The Lit", type: "Type 3.0", text: "Kept a star where the face used to be." },
  ],
} as const;
