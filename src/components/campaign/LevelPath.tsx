"use client";

import Link from "next/link";
import { useState } from "react";
import { formatCoins } from "@/lib/format";
import type { CampaignOverview } from "@/server/modules/matches/campaign-service";
import { BotEmblem } from "./BotEmblem";
import "./campaign.css";

const CHAPTER = 10;
const power = (n: number) => n.toLocaleString("tr-TR");

/** The next opponent in a big card, then the levels in chapters of ten. Display only. */
export function LevelPath({ overview }: { overview: CampaignOverview }) {
  const { levels, highestCleared } = overview;
  const next = levels[Math.min(highestCleared, levels.length - 1)];
  const done = highestCleared >= levels.length;
  const [chapter, setChapter] = useState(Math.floor((next.level - 1) / CHAPTER));
  const chapters = Array.from({ length: Math.ceil(levels.length / CHAPTER) }, (_, i) => levels.slice(i * CHAPTER, (i + 1) * CHAPTER));

  return (
    <div className="career">
      <Link className="next-match" href={`/matches/level/${next.level}`}>
        <span className="next-emblem"><BotEmblem club={next.emblem} big /></span>
        <span className="next-info">
          <small>{done ? "Yol tamamlandı" : `Sıradaki maç · Level ${next.level}`}</small>
          <strong>{next.name}</strong>
          <span className="next-facts">
            <b>Güç {power(next.power)}</b>
            {!done && <b>{formatCoins(next.coins)} coin</b>}
            {!done && next.cardOvr ? <b className="is-gold">+ {next.cardOvr} kart</b> : null}
            {next.remainingMs > 0 ? <b>{Math.ceil(next.remainingMs / 60000)} dk bekle</b> : null}
          </span>
        </span>
        <span className="next-go">Rakibi gör ›</span>
      </Link>

      <div className="chapters" role="group" aria-label="Bölümler">
        {chapters.map((list, i) => {
          const cleared = list.filter((l) => l.cleared).length;
          return (
            <button type="button" key={i} className={i === chapter ? "is-on" : ""} aria-pressed={i === chapter} onClick={() => setChapter(i)}>
              <strong>{list[0].level}–{list[list.length - 1].level}</strong>
              <small>{cleared === list.length ? "✓ Tamam" : `${cleared}/${list.length}`}</small>
              <progress max={list.length} value={cleared} />
            </button>
          );
        })}
      </div>

      <ol className="level-grid">
        {chapters[chapter].map((l) => (
          <li key={l.level} className={`level-card${l.cleared ? " is-cleared" : ""}${!done && l.level === next.level ? " is-current" : ""}${l.unlocked ? "" : " is-locked"}`}>
            <Link href={`/matches/level/${l.level}`} aria-current={!done && l.level === next.level ? "step" : undefined}>
              <span className="level-top"><b>Level {l.level}</b><i>{l.cleared ? "✓" : l.unlocked ? "Oyna" : "Kilitli"}</i></span>
              <BotEmblem club={l.emblem} big />
              <strong>{l.name}</strong>
              <small>Güç {power(l.power)}</small>
              {l.cardOvr ? <em>{l.cardOvr} kart ödülü</em> : null}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
