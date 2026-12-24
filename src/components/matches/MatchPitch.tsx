"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { MatchEvent, MatchTeam, Side } from "@/engine/match/types";
import { FOUL_LUNGE_MS, frameAt, PITCH_H, PITCH_W, smooth, TUNNEL, walkOffFrame, type Frame, type WalkFrame } from "./pitch-logic";
import "./match-pitch.css";

/** Top-down view of the match. Display only: it draws the stored events, home attacks to the right. */
export function MatchPitch({ lineups, events, times, startRef, ended }: {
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
      setFrame((previous) => smooth(previous, frameAt(lineups, events, times, elapsed), dt));
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [ended, lineups, events, times, startRef]);

  const names = useMemo(
    () => new Map((["home", "away"] as const).flatMap((s) => [...lineups[s].starters, ...lineups[s].bench]).map((p) => [p.id, p.name])),
    [lineups],
  );
  const live = frame ?? frameAt(lineups, events, times, 0);
  const { dots, ball } = ended ? (walk ?? live) : live;
  const carrier = ended ? null : live.carrier;
  const banner = ended ? "Maç bitti" : live.banner;
  const holder = dots.find((d) => d.id === carrier);
  const foul = ended ? null : (live.foul ?? null);
  const hit = foul !== null && foul.since >= FOUL_LUNGE_MS;
  const fouler = foul ? dots.find((d) => d.id === foul.fouler) : undefined;
  // 0 -> 1 over the half second after the contact.
  const burst = foul ? Math.min(1, Math.max(0, (foul.since - FOUL_LUNGE_MS) / 500)) : 0;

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
        {foul && fouler && !hit ? (
          <line className="mp-slide" x1={fouler.x + (fouler.x - foul.x) * 0.7} y1={fouler.y + (fouler.y - foul.y) * 0.7} x2={fouler.x} y2={fouler.y} />
        ) : null}
        {dots.map((d) => {
          const className = `mp-player is-${d.side}${d.keeper ? " is-keeper" : ""}`;
          return hit && d.id === foul.victim ? (
            <ellipse key={d.id} className={`${className} is-down`} cx={d.x} cy={d.y} rx="2.8" ry="1.2" transform={`rotate(-20 ${d.x} ${d.y})`} />
          ) : (
            <circle key={d.id} className={className} cx={d.x} cy={d.y} r="1.9" />
          );
        })}
        {hit && burst < 1 ? (
          <g className="mp-impact" transform={`translate(${foul.x} ${foul.y})`} opacity={1 - burst}>
            <circle r={2 + burst * 6} />
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <line key={angle} x1={2.4 + burst * 3} x2={4.6 + burst * 4} transform={`rotate(${angle})`} />
            ))}
          </g>
        ) : null}
        {hit && foul.card && fouler ? (
          <rect className={`mp-card is-${foul.card}`} x={fouler.x - 1.1} y={fouler.y - 7} width="2.2" height="3.2" rx="0.3" />
        ) : null}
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
