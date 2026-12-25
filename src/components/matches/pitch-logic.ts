// Pure helpers for the 2D pitch. They only illustrate the stored event log: the passes and runs
// between events are representative, nothing here changes or decides anything about the match.
// Every frame depends only on (lineups, events, elapsed), so both players of a live match see the same.
import type { MatchEvent, MatchTeam, Position, Side } from "../../engine/match/types.ts";
import { HALFTIME_PAUSE_MS } from "./replay-logic.ts";

export const PITCH_W = 105;
export const PITCH_H = 68;
const MID_Y = PITCH_H / 2;
/** How long before a shot its build-up starts, and how long the ball rests afterwards. */
const ATTACK_MS = 2600;
const AFTER_MS = 600;
const PASS_MS = 850;
const CELEBRATE_MS = 2500;
const KICKOFF_MS = 3800;
/** Restart after a goal or the break: the line-up stands still, the whistle goes, then the centre pass. */
const RESTART_PASS_MS = 700;
const RESTART_LEAD_MS = 900;
/** Opening kickoff: everyone stands still while the whistle blows, then the centre pass is played. */
export const KICKOFF_WHISTLE_MS = 900;
export const KICKOFF_OPEN_MS = 2200;
const CORNER_MS = 2100;
/** The tackle: the step in, then the fouled player stays down until the free kick. */
export const FOUL_LUNGE_MS = 450;
export const FOUL_MS = 1700;
const REPLAY_END = (times: readonly number[]) => times[times.length - 1] ?? 0;

export type Point = { x: number; y: number };
export type Dot = Point & { id: string; side: Side; keeper: boolean };
/** A tackle being shown: who fouled whom, where, and how long ago. */
export type Foul = Point & { fouler: string; victim: string; since: number; card: "yellow" | "red" | null };
export type Frame = { dots: Dot[]; ball: Point; carrier: string | null; banner: string | null; shot?: ShotFx | null; foul?: Foul | null };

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

type Scene = "open" | "attack" | "rest" | "celebrate" | "kickoff" | "corner" | "foul";

/** How long the small burst at the keeper's hands stays after a save. */
export const SAVE_FX_MS = 650;
/** Extra drawing for a shot: where it was struck from, and the keeper who is diving for it. `save` runs 0..1. */
export type ShotFx = { from: Point | null; keeper: string | null; save: number | null };

export function frameAt(lineups: Record<Side, MatchTeam>, events: readonly MatchEvent[], times: readonly number[], elapsed: number): Frame {
  const teams = {
    home: onPitch(lineups.home, "home", events, times, elapsed),
    away: onPitch(lineups.away, "away", events, times, elapsed),
  };
  const other = (side: Side): Side => (side === "home" ? "away" : "home");
  const flip = (side: Side, p: Point): Point => (side === "home" ? p : { x: PITCH_W - p.x, y: PITCH_H - p.y });
  const spotOf = (side: Side, id: string): Point => flip(side, teams[side].get(id)?.spot ?? { x: 50, y: MID_Y });
  const outfield = (side: Side) => [...teams[side]].filter(([, p]) => !p.keeper).map(([id]) => id);
  const keeperId = (side: Side) => [...teams[side]].find(([, p]) => p.keeper)?.[0];
  const center = { x: PITCH_W / 2, y: MID_Y };

  // The last event already shown, the next shot still to come and the last one taken.
  let shown = -1;
  while (shown + 1 < events.length && times[shown + 1] <= elapsed) shown++;
  const next = events.findIndex((e, i) => i > shown && SHOTS.has(e.type));
  let last = shown;
  while (last >= 0 && !SHOTS.has(events[last].type)) last--;
  const sinceShot = last >= 0 ? elapsed - times[last] : Infinity;
  const since = shown >= 0 ? elapsed - times[shown] : Infinity;
  const together = shown >= 0 ? events.filter((_, i) => i <= shown && times[i] === times[shown]) : [];
  const corner = together.find((e) => e.type === "corner");
  // Ordinary fouls and offsides never cut the play (banner and commentary only); a sending-off does.
  const foul = together.some((e) => e.type === "red_card") ? together.find((e) => e.type === "foul") : undefined;
  const atBreak = events[shown]?.type === "halftime" && since < HALFTIME_PAUSE_MS;
  const untilShot = next >= 0 ? times[next] - elapsed : Infinity;

  let scene: Scene = "open";
  if (atBreak) scene = "kickoff";
  else if (sinceShot < AFTER_MS) scene = "rest";
  else if (last >= 0 && events[last].type === "goal" && sinceShot < CELEBRATE_MS) scene = "celebrate";
  else if (last >= 0 && events[last].type === "goal" && sinceShot < KICKOFF_MS) scene = "kickoff";
  else if (corner && since < CORNER_MS) scene = "corner";
  else if (elapsed < KICKOFF_OPEN_MS) scene = "kickoff";
  else if (foul && since < FOUL_MS) scene = "foul";
  else if (untilShot <= ATTACK_MS) scene = "attack";

  /** Open play: the side that shoots next works the ball forward pass by pass. */
  const passing = (time: number) => {
    const k = Math.floor(time / PASS_MS);
    const holder = (step: number) => {
      const at = step * PASS_MS;
      let j = 0;
      while (j < events.length && !(times[j] > at && SHOTS.has(events[j].type))) j++;
      let p = j - 1;
      while (p >= 0 && !(times[p] <= at && SHOTS.has(events[p].type))) p--;
      const begin = p >= 0 ? times[p] : 0;
      const end = j < events.length ? times[j] - ATTACK_MS : REPLAY_END(times);
      const progress = clamp((at - begin) / Math.max(1, end - begin), 0, 1);
      let side: Side = j < events.length ? (events[j].team as Side) : noise(Math.floor(step / 6)) < 0.5 ? "home" : "away";
      // Long quiet spells: the other team has a few spells of its own.
      if (progress < 0.6 && noise(Math.floor(step / 5) + 17) < 0.45) side = other(side);
      const wanted = clamp(28 + progress * 48 + (noise(step + 3) - 0.5) * 18, 18, 84);
      const near = outfield(side).sort((a, b) => Math.abs(teams[side].get(a)!.spot.x - wanted + 8) - Math.abs(teams[side].get(b)!.spot.x - wanted + 8)).slice(0, 4);
      const id = near[(step * 3 + Math.floor(noise(step) * 2)) % Math.max(1, near.length)] ?? "";
      return { side, id, anchor: flip(side, { x: wanted, y: teams[side].get(id)?.spot.y ?? MID_Y }) };
    };
    const from = holder(k);
    const to = holder(k + 1);
    const t = ease(clamp(((time % PASS_MS) / PASS_MS - 0.4) / 0.6, 0, 1));
    return { from, to, t, anchor: lerp(from.anchor, to.anchor, t) };
  };

  /** Both teams shift with the point the play is around, and keep moving a little. */
  const shape = (side: Side, id: string, anchor: Point, attacking: boolean): Point => {
    const base = spotOf(side, id);
    if (teams[side].get(id)?.keeper) return { x: base.x, y: clamp(MID_Y + (anchor.y - MID_Y) * 0.25, 29, 39) };
    const forward = side === "home" ? 1 : -1;
    const phase = elapsed / 650 + noise(id.length + base.x * 7 + base.y) * 6.3;
    return {
      x: clamp(base.x + (anchor.x - PITCH_W / 2) * 0.45 + (attacking ? 6 : -3) * forward + Math.sin(phase) * 2.2, 3, PITCH_W - 3),
      y: clamp(base.y + (anchor.y - MID_Y) * 0.22 + Math.cos(phase * 0.8) * 2.2, 2, PITCH_H - 2),
    };
  };

  const placed = new Map<string, Point>();
  const layout = (anchor: Point, side: Side) => {
    for (const s of ["home", "away"] as const) for (const id of teams[s].keys()) placed.set(id, shape(s, id, anchor, s === side));
  };
  /** The two nearest opponents close down the ball. */
  const press = (side: Side, ball: Point) => {
    outfield(side)
      .sort((a, b) => Math.hypot(placed.get(a)!.x - ball.x, placed.get(a)!.y - ball.y) - Math.hypot(placed.get(b)!.x - ball.x, placed.get(b)!.y - ball.y))
      .slice(0, 2)
      .forEach((id, i) => placed.set(id, lerp(placed.get(id)!, { x: ball.x + (side === "home" ? -3 : 3), y: ball.y + (i ? 3.5 : -1.5) }, i ? 0.45 : 0.8)));
  };
  /** Players gather in the penalty area that `side` attacks. */
  const crowdBox = (side: Side) => {
    for (const s of ["home", "away"] as const) {
      outfield(s)
        .sort((a, b) => (s === side ? teams[s].get(b)!.spot.x - teams[s].get(a)!.spot.x : teams[s].get(a)!.spot.x - teams[s].get(b)!.spot.x))
        .slice(0, 6)
        .forEach((id, i) => placed.set(id, flip(side, { x: 90 + noise(i + (s === side ? 0 : 9)) * 10, y: 22 + i * 4.6 + (s === side ? 0 : 1.8) })));
    }
  };

  let ball: Point = center;
  let carrier: string | null = null;
  let tackle: Foul | null = null;
  let shot: ShotFx | null = null;

  if (scene === "rest" || scene === "celebrate") {
    const e = events[last];
    const side = e.team as Side;
    ball = flip(side, shotTarget(e.type, last));
    layout(flip(side, { x: 90, y: MID_Y }), side);
    if (scene === "rest" && e.type === "save" && e.keeperId) {
      carrier = e.keeperId;
      placed.set(carrier, ball);
      if (sinceShot < SAVE_FX_MS) shot = { from: null, keeper: carrier, save: sinceShot / SAVE_FX_MS };
    }
    if (scene === "celebrate") {
      // The scorer runs to the corner and his teammates follow.
      const spot = flip(side, { x: 98, y: noise(last) < 0.5 ? 6 : 62 });
      outfield(side).forEach((id, i) => {
        if (id === e.playerId) placed.set(id, spot);
        else if (i % 2 === 0) placed.set(id, { x: spot.x + (noise(i) - 0.5) * 12, y: spot.y + (noise(i + 5) - 0.5) * 10 });
      });
    }
  } else if (scene === "kickoff") {
    const afterGoal = !atBreak && elapsed >= KICKOFF_OPEN_MS;
    // The away team starts the second half.
    const side: Side = atBreak ? "away" : afterGoal ? other(events[last].team as Side) : "home";
    const passAt = atBreak ? HALFTIME_PAUSE_MS - RESTART_LEAD_MS : afterGoal ? KICKOFF_MS - RESTART_LEAD_MS : KICKOFF_WHISTLE_MS;
    const clock = atBreak ? since : afterGoal ? sinceShot : elapsed;
    for (const s of ["home", "away"] as const) {
      // Own half only; the team without the kickoff also stays out of the centre circle.
      const limit = s === side ? 48 : 42;
      for (const [id, p] of teams[s]) placed.set(id, flip(s, { x: Math.min(p.spot.x * 0.68, limit), y: p.spot.y }));
    }
    carrier = outfield(side).at(-1) ?? null;
    if (carrier) placed.set(carrier, center);
    if (carrier) {
      // The centre pass: back to the nearest teammate once the whistle has gone.
      const at = (id: string) => placed.get(id)!;
      const mate = outfield(side)
        .filter((id) => id !== carrier)
        .sort((a, b) => Math.hypot(at(a).x - center.x, at(a).y - center.y) - Math.hypot(at(b).x - center.x, at(b).y - center.y))[0];
      const t = ease(clamp((clock - passAt) / RESTART_PASS_MS, 0, 1));
      if (mate && t > 0) {
        ball = lerp(center, at(mate), t);
        carrier = t === 1 ? mate : null;
      }
    }
  } else if (scene === "corner") {
    const side = corner!.team as Side;
    const flag = flip(side, { x: PITCH_W - 0.6, y: noise(shown) < 0.5 ? 0.8 : PITCH_H - 0.8 });
    const target = flip(side, { x: 95, y: 28 + noise(shown + 1) * 12 });
    layout(flip(side, { x: 90, y: MID_Y }), side);
    crowdBox(side);
    const takers = outfield(side);
    const taker = takers[Math.floor(noise(shown + 2) * takers.length)];
    if (taker) placed.set(taker, flag);
    const p = clamp((since - 1300) / (CORNER_MS - 1300), 0, 1);
    ball = lerp(flag, target, p);
    carrier = p === 0 ? (taker ?? null) : null;
  } else if (scene === "attack") {
    const e = events[next];
    const side = e.team as Side;
    const p = clamp(1 - untilShot / ATTACK_MS, 0, 1);
    const penalty = e.type === "penalty_miss" || events.some((x, i) => i < next && x.type === "penalty" && times[i] === times[next]);
    const shootFrom = flip(side, penalty ? { x: 94, y: MID_Y } : { x: 87 + noise(next) * 6, y: 22 + noise(next + 1) * 24 });
    const id = e.playerId ?? "";
    layout(lerp(flip(side, { x: 62, y: MID_Y }), shootFrom, ease(p)), side);
    const mates = outfield(side).filter((m) => m !== id).sort((a, b) => teams[side].get(b)!.spot.x - teams[side].get(a)!.spot.x);
    const wing = e.assistId && teams[side].has(e.assistId) ? e.assistId : mates[Math.floor(noise(next + 4) * Math.min(4, mates.length))];
    const build = mates.find((m) => m !== wing) ?? wing;
    const wingAt = flip(side, { x: 78 + noise(next + 2) * 10, y: noise(next + 3) < 0.5 ? 10 : 58 });
    const buildAt = flip(side, { x: 58 + noise(next + 5) * 10, y: 20 + noise(next + 6) * 28 });
    placed.set(id, lerp(placed.get(id) ?? shootFrom, shootFrom, ease(clamp(p / 0.6, 0, 1))));
    if (penalty) {
      crowdBox(side);
      for (const [other_, at] of placed) if (other_ !== id && other_ !== keeperId(other(side)) && Math.abs(at.x - flip(side, { x: PITCH_W, y: 0 }).x) < 18) placed.set(other_, { x: flip(side, { x: 84, y: 0 }).x, y: at.y });
      placed.set(id, shootFrom);
      ball = p < 0.8 ? shootFrom : lerp(shootFrom, flip(side, shotTarget(e.type, next)), (p - 0.8) / 0.2);
      carrier = p < 0.8 ? id : null;
    } else {
      placed.set(build, buildAt);
      placed.set(wing, wingAt);
      // build-up player -> winger -> shooter -> shot
      if (p < 0.2) ball = lerp(passing(times[next] - ATTACK_MS).from.anchor, buildAt, p / 0.2);
      else if (p < 0.45) ball = lerp(buildAt, wingAt, ease(clamp((p - 0.3) / 0.15, 0, 1)));
      else if (p < 0.82) ball = lerp(wingAt, placed.get(id)!, ease(clamp((p - 0.52) / 0.16, 0, 1)));
      else ball = lerp(shootFrom, flip(side, shotTarget(e.type, next)), (p - 0.82) / 0.18);
      carrier = p >= 0.2 && p < 0.3 ? build : p >= 0.45 && p < 0.52 ? wing : p >= 0.68 && p < 0.82 ? id : null;
    }
    if (p < 0.82) press(other(side), ball);
    const struck = p >= (penalty ? 0.8 : 0.82);
    const keeper = e.keeperId ?? keeperId(other(side));
    if (keeper && p >= 0.85 && e.type === "save") placed.set(keeper, { x: placed.get(keeper)!.x, y: ball.y });
    if (struck) shot = { from: shootFrom, keeper: keeper && p >= 0.85 && e.type === "save" ? keeper : null, save: null };
  } else if (scene === "foul") {
    const side = foul!.team as Side;
    const taking = other(side);
    const spot = passing(times[shown]).anchor;
    layout(spot, taking);
    const fouler = foul!.playerId ?? "";
    const victim = outfield(taking)[Math.floor(noise(shown + 2) * outfield(taking).length)] ?? "";
    const p = clamp(since / FOUL_LUNGE_MS, 0, 1);
    const back = side === "home" ? -1 : 1;
    // Accelerating run-in from behind; after the hit the victim is knocked a little further.
    if (placed.has(fouler)) placed.set(fouler, lerp({ x: spot.x + back * 4, y: spot.y + 1.8 }, { x: spot.x + back * 1.8, y: spot.y + 0.8 }, p * p));
    const down = p < 1 ? spot : { x: spot.x - back * 1.6, y: spot.y - 0.6 };
    if (victim) placed.set(victim, down);
    ball = p < 1 ? { x: spot.x - back * 1.4, y: spot.y + 0.8 } : lerp(spot, { x: spot.x - back * 6, y: spot.y - 2.5 }, ease(clamp((since - FOUL_LUNGE_MS) / 500, 0, 1)));
    carrier = p < 1 ? victim : null;
    tackle = { ...spot, fouler, victim, since, card: "red" };
  } else {
    const { from, to, t, anchor } = passing(elapsed);
    const side = t < 0.5 ? from.side : to.side;
    layout(anchor, side);
    const at = (id: string) => placed.get(id) ?? center;
    ball = lerp(at(from.id), at(to.id), t);
    carrier = t < 0.1 ? from.id : t > 0.9 ? to.id : null;
    press(other(side), ball);
    if (carrier) ball = at(carrier);
  }

  const dots: Dot[] = [];
  for (const side of ["home", "away"] as const) {
    for (const [id, { keeper }] of teams[side]) {
      const at = placed.get(id) ?? spotOf(side, id);
      dots.push({ id, side, keeper, x: clamp(at.x, 0, PITCH_W), y: clamp(at.y, 0, PITCH_H) });
    }
  }

  // Banner of the newest event, preferring a shot result over the corner that follows it.
  let banner: string | null = null;
  if (scene === "corner") banner = since < AFTER_MS + 300 ? banner : BANNERS.corner!;
  else if (shown >= 0 && since < (events[shown].type === "halftime" ? HALFTIME_PAUSE_MS : 1500)) {
    const main = together.find((e) => e.type === "goal") ?? together.find((e) => SHOTS.has(e.type)) ?? together[together.length - 1];
    banner = BANNERS[main.type] ?? null;
  }
  if (scene === "celebrate") banner = BANNERS.goal!;
  // A sent-off player is already gone from the pitch; the fall of the victim is still shown.
  return { dots, ball, carrier, banner, foul: tackle, shot };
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
      // The tackler moves sharply; the usual easing would soften the hit away.
      return from ? { ...d, ...lerp(from, d, k(d.id === target.foul?.fouler || d.id === target.shot?.keeper ? 60 : 180)) } : d;
    }),
  };
}

/** Full time: the players stop, then walk off to the tunnel in the middle of the bottom touchline. */
export const WALK_STOP_MS = 2000;
const WALK_SPEED = 9; // pitch units per second: a slow walk
const WALK_STAGGER_MS = 2500;
export const TUNNEL: Point = { x: PITCH_W / 2, y: PITCH_H };

export type WalkFrame = { dots: Dot[]; ball: Point | null };

/** `last` is the frame on screen at the final whistle. A player who reaches the tunnel is gone. */
export function walkOffFrame(last: Frame, ms: number): WalkFrame {
  const dots: Dot[] = [];
  last.dots.forEach((d, i) => {
    // Home and away use their own side of the tunnel mouth.
    const door = { x: TUNNEL.x + (d.side === "home" ? -2.5 : 2.5), y: TUNNEL.y };
    const walked = Math.max(0, ms - WALK_STOP_MS - noise(i + 31) * WALK_STAGGER_MS);
    const distance = Math.hypot(door.x - d.x, door.y - d.y);
    const gone = (walked / 1000) * WALK_SPEED;
    if (walked > 0 && gone >= distance) return;
    dots.push(walked === 0 ? d : { ...d, ...lerp(d, door, gone / distance) });
  });
  return { dots, ball: dots.length > 0 ? last.ball : null };
}
