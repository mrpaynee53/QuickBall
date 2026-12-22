"use client";

import { useEffect, useRef, useState } from "react";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { playSound } from "@/lib/sound";
import type { PlayOutcome } from "@/server/modules/matches/campaign-service";
import { BROADCAST_MS, broadcastAt, totalTicks } from "./live-logic";

const RESULT_TEXT = { WIN: "Kazandın!", DRAW: "Berabere", LOSS: "Kaybettin" } as const;

/** Plays the server's match log like a live broadcast. Result and reward appear only at full time. */
export function LiveMatch({ outcome, onFinish }: { outcome: PlayOutcome; onFinish: () => void }) {
  const total = totalTicks(outcome.lines);
  const [tick, setTick] = useState(0);
  const now = broadcastAt(outcome.lines, tick);
  const goals = now.score.home + now.score.away;
  const finish = useRef(onFinish);
  finish.current = onFinish;

  // Based on elapsed time, so a background tab does not stretch the match.
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      setTick((t) => Math.max(t, Math.min(total, Math.floor(((Date.now() - start) / BROADCAST_MS) * total))));
    }, 500);
    return () => clearInterval(timer);
  }, [total]);

  useEffect(() => {
    if (goals > 0) playSound("fanfare");
  }, [goals]);

  useEffect(() => {
    if (now.finished) finish.current();
  }, [now.finished]);

  return (
    <section className="panel campaign-result">
      <div className="panel-head">
        <h2>{now.finished ? RESULT_TEXT[outcome.result] : "Canlı"}</h2>
        <span className="badge">{now.finished ? "Maç sonu" : now.clock}</span>
      </div>
      <p className="campaign-score" aria-live="polite">{now.score.home} - {now.score.away}</p>
      <p>Senin takımın - {outcome.opponent} · Kimyan {outcome.chemistry}</p>
      <progress className="campaign-progress" max={total} value={tick} aria-label="Maç süresi" />
      {now.finished ? (
        <>
          <p>
            Topla oynama %{outcome.stats.home.possession} - %{outcome.stats.away.possession} · Şut {outcome.stats.home.shots} - {outcome.stats.away.shots} · İsabetli {outcome.stats.home.shotsOnTarget} - {outcome.stats.away.shotsOnTarget}
          </p>
          {outcome.reward ? (
            <div className="form-success">
              Ödül: +{formatCoins(outcome.reward.coins)} coin{outcome.reward.card ? " ve bir kart (koleksiyonuna eklendi)" : ""}
            </div>
          ) : null}
          {outcome.reward?.card ? <div className="campaign-card"><PlayerCard card={outcome.reward.card} /></div> : null}
        </>
      ) : (
        <Button variant="secondary" onClick={() => setTick(total)}>Sonuca geç</Button>
      )}
      {/* Newest event on top. */}
      <ol className="campaign-lines">
        {[...now.shown].reverse().map((l) => (
          <li key={outcome.lines.indexOf(l)} className={`${l.goal ? "is-goal" : ""}${l.side === "home" ? " is-home" : ""}`}><b>{l.time}</b> {l.text}</li>
        ))}
      </ol>
    </section>
  );
}
