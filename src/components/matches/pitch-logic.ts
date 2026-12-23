// Pure helpers for the 2D pitch. They only illustrate the stored event log: the passes and runs
// between events are representative, nothing here changes or decides anything about the match.
// Every frame depends only on (lineups, events, elapsed), so both players of a live match see the same.
import type { MatchEvent, MatchTeam, Position, Side } from "../../engine/match/types.ts";

export const PITCH_W = 105;
export const PITCH_H = 68;
const MID_Y = PITCH_H / 2;
/** How long before a shot its build-up starts, and how long the ball rests afterwards. */
const ATTACK_MS = 1800;
const AFTER_MS = 500;
const PASS_MS = 700;

export type Point = { x: number; y: number };
export type Dot = Point & { id: string; side: Side; keeper: boolean };
export type Frame = { dots: Dot[]; ball: Point; carrier: string | null; banner: string | null };

/** Home team's base spot per position (home attacks to the right). */
const BASE: Record<Position, Point> = {
  GK: { x: 5, y: 34 },
  LB: { x: 24, y: 10 }, CB: { x: 20, y: 34 }, RB: { x: 24, y: 58 }, LWB: { x: 31, y: 7 }, RWB: { x: 31, y: 61 },
  CDM: { x: 34, y: 34 }, CM: { x: 45, y: 34 }, CAM: { x: 57, y: 34 }, LM: { x: 46, y: 9 }, RM: { x: 46, y: 59 },
  LW: { x: 68, y: 10 }, RW: { x: 68, y: 58 }, CF: { x: 64, y: 34 }, ST: { x: 72, y: 34 },
};

const SHOTS: ReadonlySet<MatchEvent["type"]> = new Set(["goal", "save", "miss", "post", "penalty_miss"]);

function startingSpots(team: MatchTeam): Map<string, { spot: Point; keeper: boolean }> {
  const out = new Map<string, { spot: Point; keeper: boolean }>();
  const byPosition = new Map<Position, string[]>();
  for (const p of team.starters) byPosition.set(p.position, [...(byPosition.get(p.position) ?? []), p.id]);
  for (const [position, ids] of byPosition) {
    const gap = position === "CB" || position === "CM" || position === "CDM" ? 15 : 11;
    ids.forEach((id, i) => {
      const spot = { x: BASE[position].x, y: BASE[position].y + (i - (ids.length - 1) / 2) * gap };
      out.set(id, { spot, keeper: position === "GK" });
    });
  }
  return out;
}

/** Who is on the pitch after the events up to `elapsed`: substitutes take the spot, sent-off players leave. */
function onPitch(team: MatchTeam, side: Side, events: readonly MatchEvent[], times: readonly number[], elapsed: number) {
  const spots = startingSpots(team);
  for (let i = 0; i < events.length && times[i] <= elapsed; i++) {
    const e = events[i];
    if (e.team !== side) continue;
    if (e.type === "substitution" && e.playerId && e.outId) {
      const old = spots.get(e.outId);
      if (old) {
        spots.delete(e.outId);
        spots.set(e.playerId, old);
      }
    } else if ((e.type === "red_card" || e.type === "injury") && e.playerId) {
      // An injured player who is replaced keeps the spot until the substitution event.
      const replaced = e.type === "injury" && events[i + 1]?.type === "substitution" && events[i + 1].outId === e.playerId;
      if (!replaced) spots.delete(e.playerId);
    }
  }
  return spots;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const ease = (t: number) => t * t * (3 - 2 * t);
/** A fixed pseudo-random number in [0, 1) for a whole number, so frames are repeatable. */
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Where the ball ends up for a shot by the home side; the away side is mirrored. */
function shotTarget(type: MatchEvent["type"], i: number): Point {
  const high = noise(i) < 0.5 ? -1 : 1;
  if (type === "goal") return { x: PITCH_W + 1, y: MID_Y + high * 2.4 };
  if (type === "post") return { x: PITCH_W, y: MID_Y + high * 3.7 };
  if (type === "miss") return { x: PITCH_W + 1.5, y: MID_Y + high * 9 };
  return { x: PITCH_W - 3, y: MID_Y + high * 2 }; // saved
}

const BANNERS: Partial<Record<MatchEvent["type"], string>> = {
  goal: "GOL!", save: "Kurtarış", miss: "Aut", post: "Direk", penalty_miss: "Penaltı kaçtı", corner: "Korner",
  foul: "Faul", offside: "Ofsayt", yellow_card: "Sarı kart", red_card: "Kırmızı kart", injury: "Sakatlık",
  substitution: "Oyuncu değişikliği", halftime: "Devre arası", penalty: "Penaltı",
};

export function frameAt(lineups: Record<Side, MatchTeam>, events: readonly MatchEvent[], times: readonly number[], elapsed: number): Frame {
  const teams = {
    home: onPitch(lineups.home, "home", events, times, elapsed),
    away: onPitch(lineups.away, "away", events, times, elapsed),
  };
  const flip = (side: Side, p: Point): Point => (side === "home" ? p : { x: PITCH_W - p.x, y: PITCH_H - p.y });
  const spotOf = (side: Side, id: string): Point => flip(side, teams[side].get(id)?.spot ?? { x: 50, y: MID_Y });

  // The last event already shown, and the next shot still to come.
  let shown = -1;
  while (shown + 1 < events.length && times[shown + 1] <= elapsed) shown++;
  const next = events.findIndex((e, i) => i > shown && SHOTS.has(e.type));
  let previousShot = shown;
  while (previousShot >= 0 && !SHOTS.has(events[previousShot].type)) previousShot--;
  const resting = previousShot >= 0 && elapsed - times[previousShot] < AFTER_MS;

  /** Open play: the ball is passed between outfield players, the side changing now and then. */
  const openPlay = (): { ball: Point; carrier: string | null } => {
    const n = Math.floor(elapsed / PASS_MS);
    const holder = (k: number): { id: string | null; at: Point } => {
      const side: Side = noise(Math.floor(k / 4) + 7) < 0.5 ? "home" : "away";
      const ids = [...teams[side]].filter(([, p]) => !p.keeper).map(([id]) => id);
      const id = ids[Math.floor(noise(k) * ids.length)] ?? null;
      return { id, at: id ? spotOf(side, id) : { x: PITCH_W / 2, y: MID_Y } };
    };
    const from = holder(n);
    const to = holder(n + 1);
    const t = ease(clamp(((elapsed % PASS_MS) / PASS_MS - 0.35) / 0.65, 0, 1));
    return { ball: lerp(from.at, to.at, t), carrier: t < 0.1 ? from.id : t > 0.9 ? to.id : null };
  };

  let ball: Point;
  let carrier: string | null = null;
  let shooter: { id: string; at: Point } | null = null;
  let diving: { id: string; y: number } | null = null;

  if (resting) {
    const e = events[previousShot];
    ball = flip(e.team as Side, shotTarget(e.type, previousShot));
    if (e.type === "save") {
      carrier = e.keeperId ?? null;
      if (e.keeperId) diving = { id: e.keeperId, y: ball.y };
    }
  } else if (next >= 0 && times[next] - elapsed <= ATTACK_MS) {
    const e = events[next];
    const side = e.team as Side;
    const p = clamp(1 - (times[next] - elapsed) / ATTACK_MS, 0, 1);
    const penalty = e.type === "penalty_miss" || events.slice(0, next).some((x, i) => x.type === "penalty" && times[i] === times[next]);
    const from = penalty ? flip(side, { x: 94, y: MID_Y }) : flip(side, { x: 87 + noise(next) * 6, y: 22 + noise(next + 1) * 24 });
    const start = flip(side, { x: 50 + noise(next + 2) * 14, y: 10 + noise(next + 3) * 48 });
    const id = e.playerId ?? "";
    shooter = { id, at: lerp(spotOf(side, id), from, ease(clamp(p / 0.6, 0, 1))) };
    if (penalty) ball = p < 0.75 ? from : lerp(from, flip(side, shotTarget(e.type, next)), (p - 0.75) / 0.25);
    else if (p < 0.5) ball = lerp(start, from, ease(p / 0.5));
    else if (p < 0.75) ball = from;
    else ball = lerp(from, flip(side, shotTarget(e.type, next)), (p - 0.75) / 0.25);
    // Leave open play smoothly instead of jumping to the start of the attack.
    if (!penalty && p < 0.2) ball = lerp(openPlay().ball, ball, p / 0.2);
    if (p >= 0.45 && p < 0.75) carrier = id;
    const keeper = e.keeperId ?? [...teams[side === "home" ? "away" : "home"]].find(([, v]) => v.keeper)?.[0];
    if (keeper && p >= 0.75 && e.type === "save") diving = { id: keeper, y: ball.y };
  } else {
    ({ ball, carrier } = openPlay());
  }

  // Both teams move with the ball and drift a little so nobody stands still.
  const dots: Dot[] = [];
  for (const side of ["home", "away"] as const) {
    let k = 0;
    for (const [id, { keeper }] of teams[side]) {
      const base = spotOf(side, id);
      const phase = elapsed / 600 + k++ * 1.7 + (side === "home" ? 0 : 3);
      let at: Point = keeper
        ? { x: base.x, y: clamp(MID_Y + (ball.y - MID_Y) * 0.25, 29, 39) }
        : {
            x: clamp(base.x + (ball.x - PITCH_W / 2) * 0.3 + Math.sin(phase) * 1.2, 3, PITCH_W - 3),
            y: clamp(base.y + (ball.y - MID_Y) * 0.15 + Math.cos(phase * 0.8) * 1.2, 2, PITCH_H - 2),
          };
      if (shooter?.id === id) at = shooter.at;
      else if (diving?.id === id) at = { x: at.x, y: diving.y };
      else if (carrier === id) at = ball;
      dots.push({ id, side, keeper, ...at });
    }
  }

  // Banner of the newest event, preferring a shot result over the corner that follows it.
  let banner: string | null = null;
  if (shown >= 0) {
    const since = times[shown];
    const hold = events[shown].type === "halftime" ? 4000 : 1200;
    if (elapsed - since < hold) {
      const together = events.filter((_, i) => i <= shown && times[i] === since);
      const main = together.find((e) => e.type === "goal") ?? together.find((e) => SHOTS.has(e.type)) ?? together[together.length - 1];
      banner = BANNERS[main.type] ?? null;
    }
  }
  return { dots, ball, carrier, banner };
}

/** Eases the drawn positions towards the target frame, so nothing jumps between two scenes. */
export function smooth(previous: Frame | null, target: Frame, dtMs: number): Frame {
  if (!previous) return target;
  const k = (tau: number) => 1 - Math.exp(-Math.max(0, dtMs) / tau);
  const before = new Map(previous.dots.map((d) => [d.id, d]));
  return {
    ...target,
    ball: lerp(previous.ball, target.ball, k(60)),
    dots: target.dots.map((d) => {
      const from = before.get(d.id);
      return from ? { ...d, ...lerp(from, d, k(180)) } : d;
    }),
  };
}
