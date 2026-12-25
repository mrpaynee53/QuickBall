// Match engine types. PURE: no imports from Next.js, Prisma or server/ (ARCHITECTURE.md section 4).

export type Position =
  | "GK" | "CB" | "LB" | "RB" | "LWB" | "RWB" | "CDM" | "CM" | "CAM" | "LM" | "RM" | "LW" | "RW" | "CF" | "ST";

export type Side = "home" | "away";
export type Line = "GK" | "DEF" | "MID" | "ATT";

export type MatchPlayer = {
  /** UserCard id for a real player, any unique id for a bot player. */
  id: string;
  name: string;
  /** Slot position for a starter; the player's main position for a substitute. */
  position: Position;
  /**
   * Rating used in this match: the card OVR with chemistry already applied by the caller.
   * The engine never reads chemistry itself and never changes a card's own OVR.
   */
  rating: number;
  /** Shirt number chosen by the owner. Display only: the engine never reads it. */
  number?: number;
};

export type MatchTeam = {
  name: string;
  /** Exactly 11, exactly one goalkeeper. */
  starters: MatchPlayer[];
  /** 0 to 5 substitutes. They do not count towards team strength until they enter the pitch. */
  bench: MatchPlayer[];
};

export type MatchInput = {
  /** Same seed and same input always give the same match (GAME_DESIGN.md section 7). */
  seed: string | number;
  home: MatchTeam;
  away: MatchTeam;
};

export type TeamStrength = {
  attack: number;
  midfield: number;
  defense: number;
  goalkeeper: number;
  /** Plain average of the 11 players on the pitch. */
  overall: number;
};

export type EventType =
  | "kickoff"
  | "goal"
  | "save"
  | "miss"
  | "post"
  | "corner"
  | "foul"
  | "offside"
  | "substitution"
  | "penalty"
  | "penalty_miss"
  | "injury"
  /** Cards are part of the event vocabulary (GAME_DESIGN.md section 7) but the engine does not produce them yet. */
  | "yellow_card"
  | "red_card"
  | "halftime"
  | "fulltime";

export type MatchEvent = {
  /** 1-90, or 0 for the kick-off. "45+2" is minute 45, extra 2. */
  minute: number;
  extra: number;
  type: EventType;
  /** The team the event belongs to: the attacking side for shots, the fouling side for fouls, the carded player's side for cards. */
  team?: Side;
  /** Shooter (goal, save, miss, post), fouling player, offside player, carded player or the player coming on. */
  playerId?: string;
  /** Goal only: the player who made the goal, when there was one. */
  assistId?: string;
  /** Save only: the goalkeeper who saved it. */
  keeperId?: string;
  /** Substitution only: the player going off. */
  outId?: string;
  /** Goal and full-time events: the score after the event. */
  score?: { home: number; away: number };
};

export type TeamStats = {
  /** Whole percent; home + away is always 100. */
  possession: number;
  goals: number;
  shots: number;
  shotsOnTarget: number;
  /** Saves made by this team's goalkeeper. */
  saves: number;
  posts: number;
  corners: number;
  fouls: number;
  offsides: number;
};

export type MatchResult = {
  seed: string | number;
  score: { home: number; away: number };
  winner: Side | "draw";
  events: MatchEvent[];
  stats: Record<Side, TeamStats>;
  /** Strength at kick-off, from the starting eleven only. */
  strength: Record<Side, TeamStrength>;
  substitutions: Record<Side, number>;
};
