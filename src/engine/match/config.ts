// Every tunable number of the match engine lives here, so balancing never touches the logic.
// These are PROPOSED values (GAME_DESIGN.md section 14: the formulas are not approved yet).
// tests/match-engine.test.ts checks the balance of the whole set; change numbers, run the tests.

export const MATCH_CONFIG = {
  /** How the four functional ratings are built from the average rating of each line. */
  weights: {
    attack: { ATT: 0.7, MID: 0.3 },
    midfield: { MID: 0.7, ATT: 0.15, DEF: 0.15 },
    defense: { DEF: 0.7, MID: 0.3 },
  },

  /** One tick is one minute of play; stoppage-time minutes are ticks too. */
  possession: {
    /** Chance of having the ball in a tick = 0.5 + perRating * (own midfield - opponent midfield). */
    perRating: 0.0075,
    min: 0.3,
    max: 0.7,
  },

  /** Chance per tick that the team with the ball starts an attack. */
  attackPerTick: 0.4,

  /** An attack becomes a shot: base + perRating * (attack - opponent defense), kept between min and max. */
  shot: { base: 0.6, perRating: 0.01, min: 0.25, max: 0.85 },
  /** A shot hits the post (checked before anything else). */
  postChance: 0.04,
  /** A shot on target: base + perRating * (shooter rating - 75). */
  onTarget: { base: 0.4, perRating: 0.01, min: 0.25, max: 0.6 },
  /** A shot on target is a goal: base + perRating * (shooter rating - goalkeeper rating). */
  goal: { base: 0.3, perRating: 0.0075, min: 0.08, max: 0.6 },
  /** A goal has an assist from another outfield player. */
  assistChance: 0.75,
  /** Corner after a save / after a missed shot. */
  cornerAfterSave: 0.3,
  cornerAfterMiss: 0.15,

  /** Who takes the shot: line weight times (rating / 75) cubed. */
  shooterLineWeight: { ATT: 6, MID: 2.5, DEF: 0.7, GK: 0 },
  /** Who makes the assist. */
  assistLineWeight: { ATT: 3, MID: 3, DEF: 1, GK: 0 },

  foulPerTick: 0.2,
  /** Share of fouls committed by the team WITHOUT the ball. */
  foulByDefendingShare: 0.6,
  foulLineWeight: { ATT: 1, MID: 2, DEF: 3, GK: 0 },
  offsidePerTick: 0.055,

  /** A foul by the defending side is a penalty with this chance (about one match in four has one). */
  penaltyChance: 0.025,
  /** Penalty scored: base + perRating * (taker - goalkeeper). */
  penaltyGoal: { base: 0.76, perRating: 0.005, min: 0.55, max: 0.9 },
  /** After a foul the fouled side loses a player to injury with this chance. */
  injuryChance: 0.012,

  /**
   * Cards (owner approved, GAME_DESIGN.md v1.8). Checked after every foul: first a direct red card, otherwise a yellow card.
   * A second yellow card for the same player is also a red card. No suspension in later matches.
   */
  cards: {
    redChance: 0.005,
    yellowChance: 0.15,
    /** Safety net: a team is never reduced below this many players on the pitch. */
    minPlayers: 7,
  },

  /** Stoppage time in minutes: first half 1-3, second half 2-5. */
  addedTime: { firstHalf: { min: 1, max: 3 }, secondHalf: { min: 2, max: 5 } },

  substitutions: {
    max: 3,
    /** Substitutions are planned between these minutes of the second half. */
    earliest: 58,
    latest: 82,
    /** A substitute only comes on for a starter of the same line if he is at least this much better. */
    minGain: 1,
  },
} as const;
