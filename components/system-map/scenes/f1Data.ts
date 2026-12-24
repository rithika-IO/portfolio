/**
 * Real numbers from the F1-winner-prediction repository. The history comes from
 * f1_features.csv, the races from predictions_2026.csv.
 */

/**
 * How often each start led to each finish in 2020 to 2025. Rows are finishing
 * positions and columns are starting positions, both from 1st to 20th. The 31
 * starts from the pit lane are left out.
 */
export const RESULT_COUNTS: readonly (readonly number[])[] = [
  [72, 26, 13, 6, 2, 4, 1, 1, 1, 3, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
  [17, 48, 30, 14, 8, 4, 5, 0, 0, 1, 2, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [14, 23, 24, 25, 16, 6, 5, 2, 1, 2, 2, 3, 1, 0, 2, 0, 1, 0, 4, 0],
  [8, 8, 14, 32, 22, 10, 4, 8, 12, 2, 4, 2, 0, 0, 1, 3, 0, 1, 0, 0],
  [2, 2, 11, 14, 20, 21, 17, 8, 8, 3, 8, 2, 1, 0, 4, 2, 2, 0, 4, 1],
  [1, 3, 8, 8, 13, 27, 21, 14, 8, 4, 4, 7, 6, 0, 2, 1, 1, 1, 0, 2],
  [2, 3, 7, 10, 7, 13, 19, 17, 12, 10, 11, 6, 2, 2, 1, 2, 3, 2, 1, 1],
  [1, 1, 3, 2, 9, 11, 9, 14, 13, 13, 13, 11, 8, 8, 1, 4, 4, 0, 3, 2],
  [1, 3, 3, 2, 3, 7, 6, 15, 17, 21, 9, 7, 8, 6, 3, 5, 1, 6, 3, 4],
  [0, 1, 3, 3, 3, 3, 5, 9, 7, 13, 6, 7, 14, 12, 17, 6, 3, 7, 5, 5],
  [0, 3, 0, 1, 4, 2, 8, 4, 7, 7, 15, 19, 10, 13, 7, 9, 5, 7, 4, 4],
  [0, 0, 0, 0, 3, 3, 5, 2, 7, 9, 6, 15, 11, 11, 12, 8, 14, 9, 6, 8],
  [0, 0, 0, 1, 0, 2, 6, 9, 7, 7, 7, 14, 10, 15, 17, 3, 10, 5, 11, 2],
  [0, 0, 0, 0, 1, 2, 1, 2, 4, 8, 9, 3, 12, 8, 14, 12, 14, 14, 16, 10],
  [1, 1, 0, 1, 1, 2, 4, 7, 5, 3, 5, 5, 10, 11, 13, 12, 15, 13, 11, 9],
  [0, 2, 0, 0, 2, 1, 2, 1, 2, 2, 4, 7, 7, 11, 6, 21, 12, 17, 14, 15],
  [0, 0, 3, 4, 5, 0, 2, 1, 2, 6, 8, 8, 6, 8, 6, 12, 12, 17, 17, 11],
  [1, 3, 3, 1, 5, 5, 6, 4, 4, 3, 2, 6, 8, 7, 9, 13, 11, 11, 9, 18],
  [6, 1, 8, 2, 2, 5, 1, 7, 7, 4, 5, 4, 9, 9, 10, 9, 11, 8, 14, 6],
  [5, 3, 1, 5, 5, 3, 3, 5, 7, 9, 10, 5, 6, 8, 4, 8, 11, 10, 8, 8],
];

export interface RacePrediction {
  name: string;
  /** The five highest chances, best first. Votes are trees out of 100. */
  chances: readonly { code: string; votes: number }[];
  /** Surname of the driver with the most votes. */
  pick: string;
  /** Who really finished first, second and third. */
  podium: readonly [string, string, string];
}

/** The 2026 races, which the model never saw while it was trained. */
export const RACES: readonly RacePrediction[] = [
  {
    name: "Australia",
    chances: [
      { code: "RUS", votes: 79 },
      { code: "NOR", votes: 9 },
      { code: "ANT", votes: 8 },
      { code: "LEC", votes: 5 },
      { code: "PER", votes: 1 },
    ],
    pick: "Russell",
    podium: ["RUS", "ANT", "LEC"],
  },
  {
    name: "China",
    chances: [
      { code: "ANT", votes: 29 },
      { code: "RUS", votes: 13 },
      { code: "VER", votes: 12 },
      { code: "LEC", votes: 4 },
      { code: "HAM", votes: 2 },
    ],
    pick: "Antonelli",
    podium: ["ANT", "RUS", "HAM"],
  },
  {
    name: "Japan",
    chances: [
      { code: "ANT", votes: 31 },
      { code: "VER", votes: 24 },
      { code: "RUS", votes: 13 },
      { code: "LEC", votes: 7 },
      { code: "ALO", votes: 2 },
    ],
    pick: "Antonelli",
    podium: ["ANT", "PIA", "LEC"],
  },
  {
    name: "Miami",
    chances: [
      { code: "ANT", votes: 37 },
      { code: "VER", votes: 16 },
      { code: "NOR", votes: 11 },
      { code: "LEC", votes: 9 },
      { code: "PIA", votes: 2 },
    ],
    pick: "Antonelli",
    podium: ["ANT", "NOR", "PIA"],
  },
];
