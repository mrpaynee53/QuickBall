"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { MatchEvent, MatchTeam, Side, TeamStats } from "@/engine/match/types";
import { Button } from "@/components/ui/Button";
import { ClubBadge } from "@/components/club/ClubBadge";
import { playSound, startCrowd, unlockSound, type SoundName } from "@/lib/sound";
import { resultFor } from "@/server/modules/social/social-logic";
import { rewardLabel } from "@/server/modules/matches/reward-logic";
import { ShareResult } from "./ShareResult";
import { REPLAY_TOTAL_MS, eventTimes, minuteAt, minuteLabel, scoreAfter, scorers } from "./replay-logic";
import { MatchPitch } from "./MatchPitch";
import { Rematch, SkipVote } from "./MatchActions";
import { formatCoins } from "@/lib/format";
import { BotEmblem } from "@/components/campaign/BotEmblem";
import { holdCoins, isSkipped, markSkipped } from "@/components/social/pulse-store";
import "../social/social.css";
import "./scoreboard.css";

export type BroadcastData = {
  viewerSide: Side;
  viewerReward: string | null;
  /** False when this friend match was past the daily rewarded ones. */
  viewerRewarded?: boolean;
  rewardsUsed?: number | null;
  vsBot: boolean;
  logos: Record<Side, string | null>;
  lineups: Record<Side, MatchTeam>;
  events: MatchEvent[];
  stats: Record<Side, TeamStats>;
  score: { home: number; away: number };
  winner: Side | "draw";
  /** Campaign only: the text under the result and the bot team's emblem (away side). */
  outcomeNote?: string;
  awayEmblem?: string;
  /** Time since kickoff when the page was built: live friend match, or any campaign match. */
  liveMs?: number;
  matchId: string;
  viewerCoins: number;
  viewerBet: { stake: number; win: number } | null;
  kits: Record<Side, string>;
  /** Username of the friend, for the rematch button. */
  opponent?: string | null;
  /** Campaign only: the player may skip to the result. A live friend match cannot be skipped. */
  skippable?: boolean;
};

/** Sound for each kind of event; events not listed are silent. */
const SOUND_OF: Partial<Record<MatchEvent["type"], SoundName>> = {
  kickoff: "whistle",
  goal: "goal",
  save: "save",
  post: "post",
  miss: "miss",
  offside: "offside",
  substitution: "sub",
  yellow_card: "card",
  red_card: "redcard",
  penalty: "whistle",
  penalty_miss: "miss",
  injury: "card",
  halftime: "halftime",
  fulltime: "fulltime",
};

/** Kickoff of each match on this device's clock. Kept while the app is open. */
const kickoffs = new Map<string, number>();

/**
 * Replays the stored event log like a live broadcast (3 minutes). Nothing is decided here:
 * the server already played the match and saved every event.
 */
export function MatchBroadcast({ data, chat, nextHref, afterMatch }: { afterMatch?: ReactNode; data: BroadcastData; chat?: ReactNode; nextHref?: string | null }) {
  const { events, lineups, logos, stats, viewerSide, viewerReward, vsBot, winner, outcomeNote, awayEmblem } = data;
  const times = useMemo(() => eventTimes(events), [events]);
  const [shown, setShown] = useState(0);
  const done = shown >= events.length;
  const [clock, setClock] = useState("0'");
  // A viewer who saw the match in progress stays on the pitch after full time until "Devam".
  const [leaving, setLeaving] = useState(false);
  const seen = useRef(0);
  const [tab, setTab] = useState<"stats" | "lineups">("stats");
  const over = done && !leaving;
  // Quiet stadium murmur while the match is on screen.
  useEffect(() => (over ? undefined : startCrowd()), [over]);
  // Kickoff moment on this device; taken once, so a page refresh never restarts a live match.
  // "Back" can show a cached page with an old liveMs; the earliest kickoff estimate is the right one.
  const [kickoff] = useState(() => {
    if (data.liveMs === undefined) return null;
    const estimate = performance.now() - data.liveMs;
    const value = Math.min(estimate, kickoffs.get(data.matchId) ?? estimate);
    kickoffs.set(data.matchId, value);
    return value;
  });
  const live = kickoff !== null && !data.skippable;
  const startRef = useRef<number | null>(null);
  const [countdown, setCountdown] = useState(() => Math.ceil(Math.max(0, -(data.liveMs ?? 0)) / 1000));

  useEffect(() => {
    if ((data.skippable && isSkipped(data.matchId)) || (!live && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      setShown(events.length);
      return;
    }
    const start = kickoff ?? performance.now();
    startRef.current = start;
    const timer = setInterval(() => {
      const elapsed = performance.now() - start;
      setCountdown(Math.ceil(Math.max(0, -elapsed) / 1000));
      setClock(minuteAt(events, elapsed));
      let n = 0;
      while (n < times.length && times[n] <= elapsed) n++;
      // Watched to the end (not opened after full time, not skipped).
      if (n >= times.length && seen.current > 0 && seen.current < times.length) setLeaving(true);
      seen.current = Math.max(seen.current, n);
      setShown((prev) => Math.max(prev, n)); // "skip" can only move forward
      if (n >= times.length) clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [events, times, kickoff, live, data.skippable, data.matchId]);

  // Coins of a match still on air stay out of the balance until the final whistle, then arrive with a sound.
  const onAir = data.liveMs !== undefined && data.liveMs < REPLAY_TOTAL_MS;
  const paid = useRef(false);
  useEffect(() => {
    if (!onAir) return;
    holdCoins(done ? 0 : data.viewerCoins);
    window.dispatchEvent(new Event("qb:pulse"));
    if (done && !paid.current && data.viewerCoins + (data.viewerBet?.win ?? 0) > 0) {
      paid.current = true;
      playSound("coin");
    }
    return () => holdCoins(0);
  }, [onAir, done, data.viewerCoins, data.viewerBet]);

  const skipToEnd = useCallback(() => {
    seen.current = events.length;
    setShown(events.length);
  }, [events.length]);

  // Browsers start audio only after a tap or click: the first one on this page unlocks it.
  useEffect(() => {
    const unlock = () => unlockSound();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  // Sounds for the events that just appeared. A big jump ("Sonucu göster") plays nothing.
  const played = useRef(0);
  useEffect(() => {
    const from = played.current;
    played.current = shown;
    if (shown <= from || shown - from > 4) return;
    for (const e of events.slice(from, shown)) {
      const sound = SOUND_OF[e.type];
      if (sound) playSound(sound);
      if (e.type === "goal") playSound("net"); // the ball in the net, under the crowd
    }
  }, [shown, events]);

  const names = useMemo(() => {
    const map = new Map<string, string>();
    for (const side of ["home", "away"] as const) {
      for (const p of [...lineups[side].starters, ...lineups[side].bench]) map.set(p.id, p.name);
    }
    return map;
  }, [lineups]);
  const who = (id?: string) => (id ? (names.get(id) ?? "?") : "?");
  const team = (side?: Side) => (side ? lineups[side].name : "");

  function describe(e: MatchEvent): string {
    switch (e.type) {
      case "kickoff": return "Hakem düdüğü çaldı, maç başladı!";
      case "goal": return `GOL! ${who(e.playerId)} (${team(e.team)})${e.assistId ? ` · Asist: ${who(e.assistId)}` : ""}`;
      case "save": return `Kurtarış! Şut: ${who(e.playerId)}, kaleci: ${who(e.keeperId)}`;
      case "miss": return `Şut auta gitti. ${who(e.playerId)}`;
      case "post": return `Direkten döndü! ${who(e.playerId)}`;
      case "corner": return `Korner · ${team(e.team)}`;
      case "foul": return `Faul · ${who(e.playerId)} (${team(e.team)})`;
      case "offside": return `Ofsayt · ${who(e.playerId)} (${team(e.team)})`;
      case "substitution": return `Oyuncu değişikliği (${team(e.team)}) · Giren: ${who(e.playerId)}, çıkan: ${who(e.outId)}`;
      case "yellow_card": return `Sarı kart · ${who(e.playerId)} (${team(e.team)})`;
      case "red_card": return `Kırmızı kart · ${who(e.playerId)} (${team(e.team)})`;
      case "penalty": return `PENALTI! ${team(e.team)}`;
      case "penalty_miss": return `Penaltı kaçtı! ${who(e.playerId)}, kaleci: ${who(e.keeperId)}`;
      case "injury": return `Sakatlık · ${who(e.playerId)} (${team(e.team)}) oyundan çıkıyor`;
      case "halftime": return "Devre arası";
      case "fulltime": return "Maç bitti!";
    }
  }

  const score = scoreAfter(events, shown);
  const onlineOpponent = vsBot ? null : data.opponent;
  const feed = events.slice(0, shown).map((e, i) => ({ e, i })).reverse();
  const outcome = resultFor(viewerSide, winner);

  const teamBlock = (side: Side) => (
    <div className={`match-team side-${side}`}>
      {side === "away" && awayEmblem ? <BotEmblem club={awayEmblem} big /> : <ClubBadge logo={logos[side]} size={56} />}
      <span className="match-team-name">{lineups[side].name}</span>
      <ul className="match-scorers" aria-label={`${lineups[side].name} golleri`}>
        {scorers(events, shown, side).map((s) => (
          <li key={s.playerId}>
            ⚽ {who(s.playerId)} <small>{s.minutes.join(", ")}</small>
          </li>
        ))}
      </ul>
    </div>
  );

  const cards = (type: MatchEvent["type"], side: Side) => events.filter((e) => e.type === type && e.team === side).length;
  const rows: [string, number, number, string?][] = [
    ["Topla oynama", stats.home.possession, stats.away.possession, "%"],
    ["Şut", stats.home.shots, stats.away.shots],
    ["İsabetli şut", stats.home.shotsOnTarget, stats.away.shotsOnTarget],
    ["Kurtarış", stats.home.saves, stats.away.saves],
    ["Direk", stats.home.posts, stats.away.posts],
    ["Korner", stats.home.corners, stats.away.corners],
    ["Faul", stats.home.fouls, stats.away.fouls],
    ["Sarı kart", cards("yellow_card", "home"), cards("yellow_card", "away")],
    ["Kırmızı kart", cards("red_card", "home"), cards("red_card", "away")],
    ["Ofsayt", stats.home.offsides, stats.away.offsides],
  ];

  return (
    <div className={`match-page${over ? "" : " is-live"}${chat ? " has-chat" : ""}`}>
      <div className="match-stage">
        <section className="panel is-key match-board" aria-label="Skor">
          {teamBlock("home")}
          <div className="match-score" role="status" aria-live="polite">
            <strong key={score.home + score.away} className={score.home + score.away > 0 && !done ? "is-goal" : ""}>{score.home} - {score.away}</strong>
            <small>{done ? "Maç bitti" : countdown > 0 ? `${countdown} sn sonra başlıyor` : clock}</small>
          </div>
          {teamBlock("away")}
        </section>

        {over ? (
          <div className="result-strip">
            <div className={`match-outcome is-${outcome}`} role="status">
              <span>{outcome === "win" ? "Kazandın!" : outcome === "loss" ? "Kaybettin." : "Berabere."}</span>
              <small className="match-reward">
                {outcomeNote ? outcomeNote : vsBot ? "Test botu maçlarında ödül verilmez." : rewardLabel(viewerReward) ? `Ödül: ${rewardLabel(viewerReward)}` : data.viewerRewarded === false ? "Bugünkü 5 ödüllü maçın doldu, bu maç ödülsüz." : "Bu maçtan ödül yok."}
              </small>
              {!outcomeNote && data.rewardsUsed != null ? <small className="match-reward">Bugünkü ödüllü maç: {data.rewardsUsed}/5</small> : null}
            </div>
            {!vsBot && !outcomeNote && data.viewerRewarded !== false && score[viewerSide] > 0 ? (
              <div className="match-outcome">
                <span>+{formatCoins(score[viewerSide] * 1000)}</span>
                <small className="match-reward">Gol primi ({score[viewerSide]} gol)</small>
              </div>
            ) : null}
            {data.viewerBet ? (
              <div className={`match-outcome is-${data.viewerBet.win > 0 ? "win" : "loss"}`}>
                <span>{data.viewerBet.win > 0 ? `+${formatCoins(data.viewerBet.win)}` : `-${formatCoins(data.viewerBet.stake)}`}</span>
                <small className="match-reward">{data.viewerBet.win > 0 ? "Bahis kazandın" : "Bahis tutmadı"}</small>
              </div>
            ) : null}
            {(!onlineOpponent || winner !== "draw") && (
              <ShareResult
                key={data.matchId}
                victory={onlineOpponent ? {
                  names: { home: lineups.home.name, away: lineups.away.name },
                  logos, score, stats,
                } : undefined}
                result={`⚽ QuickBall · ${lineups.home.name} ${score.home} - ${score.away} ${lineups.away.name}`}
              />
            )}
            {onlineOpponent ? <Rematch opponent={onlineOpponent} /> : null}
            {afterMatch}
            {nextHref ? (
              <Link className="btn btn-primary" href={nextHref}>
                Sıradaki bot ›
              </Link>
            ) : null}
          </div>
        ) : done ? null : live ? (
          countdown > 0 ? null : <SkipVote matchId={data.matchId} onSkip={skipToEnd} />
        ) : (
          <div>
            <Button variant="secondary" className="btn-small" onClick={() => {
              if (data.skippable) markSkipped(data.matchId);
              skipToEnd();
            }}>
              Sonucu göster
            </Button>
          </div>
        )}

        {over ? null : <MatchPitch kits={data.kits} lineups={lineups} events={events} times={times} startRef={startRef} ended={done} />}
        {done && leaving ? (
          <Button variant="primary" block onClick={() => setLeaving(false)}>
            Devam
          </Button>
        ) : null}

      {over ? (
        <section className="panel match-detail" aria-label="Maç ayrıntıları">
          <div className="detail-tabs">
            <button type="button" aria-pressed={tab === "stats"} onClick={() => setTab("stats")}>İstatistikler</button>
            <button type="button" aria-pressed={tab === "lineups"} onClick={() => setTab("lineups")}>Kadrolar</button>
            <Link href="/matches">Maçlara dön</Link>
          </div>
          {tab === "stats" ? (
            <table className="match-stats">
              <tbody>
                {rows.map(([label, h, a, unit]) => (
                  <tr key={label}>
                    <td>{h}{unit}</td>
                    <th scope="row">
                      {label}
                      <span className="stat-bar" aria-hidden="true">
                        <i style={{ width: `${(h / (h + a || 1)) * 100}%` }} />
                        <i style={{ width: `${(a / (h + a || 1)) * 100}%` }} />
                      </span>
                    </th>
                    <td>{a}{unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="match-lineups">
              {(["home", "away"] as const).map((side) => (
                <div key={side}>
                  <strong>{lineups[side].name}</strong>
                  <ul>
                    {lineups[side].starters.map((p) => (
                      <li key={p.id}>
                        <span>{p.position}</span> {p.name} <small>{Number(p.rating.toFixed(1))}</small>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

        <small className="mp-credit">Gol sesi: paulw2k (Freesound, CC BY 4.0) · Alkış: klankbeeld (Freesound, CC BY)</small>
      </div>

      {chat ? <div className="match-chat">{chat}</div> : null}

      <section className="panel match-commentary" aria-label="Canlı anlatım">
        <div className="panel-head">
          <h2>Canlı anlatım</h2>
        </div>
        <ul className="match-feed">
          {feed.map(({ e, i }) => (
            <li key={i} className={`match-event is-${e.type}${e.team ? ` side-${e.team}` : ""}`}>
              <span className="match-event-time">{minuteLabel(e)}</span>
              {e.type === "yellow_card" || e.type === "red_card" ? (
                <i className={`card-icon ${e.type === "yellow_card" ? "is-yellow" : "is-red"}`} aria-hidden="true" />
              ) : null}
              <span>{describe(e)}</span>
            </li>
          ))}
        </ul>
      </section>

    </div>
  );
}
