"use client";

import { useEffect, useMemo, useState, type RefObject } from "react";
import type { MatchEvent, MatchTeam, Side } from "@/engine/match/types";
import { frameAt, PITCH_H, PITCH_W, smooth, type Frame } from "./pitch-logic";
import "./match-pitch.css";

/** Top-down view of the match. Display only: it draws the stored events, home attacks to the right. */
export function MatchPitch({ lineups, events, times, startRef }: {
  lineups: Record<Side, MatchTeam>;
  events: MatchEvent[];
  times: number[];
  /** performance.now() value of the kickoff. */
  startRef: RefObject<number | null>;
}) {
  const [frame, setFrame] = useState<Frame | null>(null);
  useEffect(() => {
    let last: number | null = null;
    let id = requestAnimationFrame(function tick(now) {
      const elapsed = Math.max(0, now - (startRef.current ?? now));
      const dt = last === null ? 0 : now - last;
      last = now;
      setFrame((previous) => smooth(previous, frameAt(lineups, events, times, elapsed), dt));
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [lineups, events, times, startRef]);

  const names = useMemo(
    () => new Map((["home", "away"] as const).flatMap((s) => [...lineups[s].starters, ...lineups[s].bench]).map((p) => [p.id, p.name])),
    [lineups],
  );
  const { dots, ball, carrier, banner } = frame ?? frameAt(lineups, events, times, 0);
  const holder = dots.find((d) => d.id === carrier);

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
        {dots.map((d) => (
          <circle key={d.id} className={`mp-player is-${d.side}${d.keeper ? " is-keeper" : ""}`} cx={d.x} cy={d.y} r="1.9" />
        ))}
        <circle className="mp-ball" cx={ball.x} cy={ball.y} r="1" />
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
