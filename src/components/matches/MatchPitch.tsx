"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { MatchEvent, MatchTeam, Side } from "@/engine/match/types";
import { shirtNumbers } from "@/lib/shirt-numbers";
import { FOUL_LUNGE_MS, frameAt, PITCH_H, PITCH_W, smooth, TUNNEL, walkOffFrame, type Frame, type WalkFrame } from "./pitch-logic";
import "./match-pitch.css";

/** Top-down view of the match. Display only: it draws the stored events, home attacks to the right. */
export function MatchPitch({ kits, lineups, events, times, startRef, ended }: {
  kits: Record<Side, string>;
  lineups: Record<Side, MatchTeam>;
  events: MatchEvent[];
  times: number[];
  /** performance.now() value of the kickoff. */
  startRef: RefObject<number | null>;
  /** The final whistle has gone: the players leave the pitch and it stays empty. */
  ended: boolean;
}) {
  const [frame, setFrame] = useState<Frame | null>(null);
  const [walk, setWalk] = useState<WalkFrame | null>(null);
  const [booked, setBooked] = useState("");
  const drawn = useRef<Frame | null>(null);
  useEffect(() => {
    drawn.current = frame;
  }, [frame]);
  useEffect(() => {
    if (!ended) return;
    const final = drawn.current ?? frameAt(lineups, events, times, times.at(-1) ?? 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      const next = walkOffFrame(final, reduced ? Number.MAX_SAFE_INTEGER : Math.max(0, now - start));
      setWalk(next);
      if (next.dots.length > 0) id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [ended, lineups, events, times]);
  useEffect(() => {
    if (ended) return;
    let last: number | null = null;
    let id = requestAnimationFrame(function tick(now) {
      const elapsed = Math.max(0, now - (startRef.current ?? now));
      const dt = last === null ? 0 : now - last;
      last = now;
      setBooked(
        events
          .filter((e, i) => e.type === "yellow_card" && times[i] + FOUL_LUNGE_MS <= elapsed)
          .map((e) => e.playerId)
          .join(" "),
      );
      setFrame((previous) => smooth(previous, frameAt(lineups, events, times, elapsed), dt));
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [ended, lineups, events, times, startRef]);

  const names = useMemo(
    () => new Map((["home", "away"] as const).flatMap((s) => [...lineups[s].starters, ...lineups[s].bench]).map((p) => [p.id, p.name])),
    [lineups],
  );
  const numbers = useMemo(
    () => new Map((["home", "away"] as const).flatMap((s) => [...shirtNumbers([...lineups[s].starters, ...lineups[s].bench])])),
    [lineups],
  );
  const live = frame ?? frameAt(lineups, events, times, 0);
  const { dots, ball } = ended ? (walk ?? live) : live;
  const carrier = ended ? null : live.carrier;
  const banner = ended ? "Maç bitti" : live.banner;
  const holder = dots.find((d) => d.id === carrier);
  const foul = ended ? null : (live.foul ?? null);
  const hit = foul !== null && foul.since >= FOUL_LUNGE_MS;
  const shot = ended ? null : (live.shot ?? null);
  const fouler = foul ? dots.find((d) => d.id === foul.fouler) : undefined;

  return (
    <div className="match-pitch">
      <svg viewBox={`-3 -2 ${PITCH_W + 6} ${PITCH_H + 4}`} role="img" aria-label="Maçın kuş bakışı görünümü">
        <rect className="mp-grass" x="-3" y="-2" width={PITCH_W + 6} height={PITCH_H + 4} />
        <g className="mp-lines">
          <rect x="0" y="0" width={PITCH_W} height={PITCH_H} />
          <line x1={PITCH_W / 2} y1="0" x2={PITCH_W / 2} y2={PITCH_H} />
          <circle cx={PITCH_W / 2} cy={PITCH_H / 2} r="9.15" />
          <rect x="0" y="13.85" width="16.5" height="40.3" />
          <rect x={PITCH_W - 16.5} y="13.85" width="16.5" height="40.3" />
          <rect x="-2" y="30.34" width="2" height="7.32" />
          <rect x={PITCH_W} y="30.34" width="2" height="7.32" />
        </g>
        <rect className="mp-tunnel" x={TUNNEL.x - 5} y={TUNNEL.y - 0.4} width="10" height="2.4" />
        {dots.map((d) => {
          const className = `mp-player is-${d.side}${d.keeper ? " is-keeper" : ""}`;
          if (shot && d.id === shot.keeper) {
            // The dive: the keeper stretches sideways along the goal line.
            return (
              <g key={d.id}>
                <ellipse className={className} style={{ fill: kits[d.side] }} cx={d.x} cy={d.y} rx="1.7" ry="3.3" transform={`rotate(${d.side === "home" ? 18 : -18} ${d.x} ${d.y})`} />
                <text className="mp-number" x={d.x} y={d.y}>{numbers.get(d.id)}</text>
              </g>
            );
          }
          return hit && d.id === foul.victim ? (
            <ellipse key={d.id} className={`${className} is-down`} style={{ fill: kits[d.side] }} cx={d.x} cy={d.y} rx="2.8" ry="1.2" transform={`rotate(-20 ${d.x} ${d.y})`} />
          ) : (
            <g key={d.id}>
              <circle className={className} style={{ fill: kits[d.side] }} cx={d.x} cy={d.y} r="2.3" />
              <text className="mp-number" x={d.x} y={d.y}>{numbers.get(d.id)}</text>
            </g>
          );
        })}
        {!ended &&
          dots
            .filter((d) => booked.split(" ").includes(d.id))
            .map((d) => <rect key={`y-${d.id}`} x={d.x + 1.2} y={d.y - 3.6} width="1.3" height="1.9" rx="0.2" fill="#ffd400" />)}
        {hit && foul.card && fouler ? (
          <rect className={`mp-card is-${foul.card}`} x={fouler.x - 1.1} y={fouler.y - 7} width="2.2" height="3.2" rx="0.3" />
        ) : null}
        {shot?.from && ball ? <line className="mp-shot-trail" x1={shot.from.x} y1={shot.from.y} x2={ball.x} y2={ball.y} /> : null}
        {shot && shot.save !== null && ball ? <circle className="mp-save-ring" cx={ball.x} cy={ball.y} r={1.4 + shot.save * 3.6} opacity={1 - shot.save} /> : null}
        {ball ? <circle className="mp-ball" cx={ball.x} cy={ball.y} r="1" /> : null}
        {holder ? (
          <text className="mp-name" x={Math.min(Math.max(holder.x, 8), PITCH_W - 8)} y={holder.y < 8 ? holder.y + 5.5 : holder.y - 3}>
            {names.get(holder.id)?.split(" ").pop()}
          </text>
        ) : null}
      </svg>
      {banner ? <strong className={`mp-banner${banner === "GOL!" ? " is-goal" : ""}`}>{banner}</strong> : null}
    </div>
  );
}
