/**
 * The story around the facts: someone in the far future finds the record of an
 * early engineer. Everything in this file is made up, apart from the scale. The
 * story speaks an old English. Facts, buttons and instructions never do.
 */

/** One short line in old lettering for every section. */
export const LORE = {
  about: "In the beginning there was but one atom",
  skills: "For every craft, the makers had a finger",
  projects: "Their engines labour still",
  /** On the plaques of the machines, in order. */
  machines: [
    "The first machine",
    "The second machine",
    "The third machine",
    "The fourth machine",
    "The last machine",
  ],
  tests: "For every trial, one lamp doth burn",
  gallery: "What we are become",
  cv: "All his deeds, writ upon two leaves",
  contact: "The listener awaiteth thee",
  helper: "Ask the listener",
  ending: "Thus endeth the record of an early engineer",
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
    { name: "Human", type: "Type 0.73", text: "Made tools, and then such tools as think." },
    { name: "The Deep Minds", type: "Type 1.0", text: "One brain for a city entire. It must needs wear a brace." },
    { name: "The Drifters", type: "Type 1.5", text: "Born where no weight was, nor any daylight." },
    { name: "The Sealed", type: "Type 2.0", text: "They shut their faces up, to dwell beside a star." },
    { name: "The Choir", type: "Type 2.5", text: "Many mouths, and but one message." },
    { name: "The Lit", type: "Type 3.0", text: "Where once a face was, there burneth a star." },
  ],
} as const;

/** What the listener says in the helper. */
export const LISTENER = {
  greeting: "Well met! Choose a question, and Rithika shall answer in his own words.",
  /** Only when there is an AI to answer. */
  invitation: "Or ask of me aught else about his work.",
  placeholder: "What wouldst thou know?",
} as const;
