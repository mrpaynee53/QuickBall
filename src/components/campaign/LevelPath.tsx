"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { CampaignOverview } from "@/server/modules/matches/campaign-service";
import { BotEmblem } from "./BotEmblem";
import "./campaign.css";

/** The 50 levels as a road from left to right. It opens at the next level to beat. */
export function LevelPath({ overview }: { overview: CampaignOverview }) {
  const road = useRef<HTMLOListElement>(null);
  const current = Math.min(overview.highestCleared + 1, overview.levels.length);

  useEffect(() => {
    const el = road.current;
    const node = el?.children[current - 1] as HTMLElement | undefined;
    if (el && node) el.scrollLeft = node.offsetLeft - (el.clientWidth - node.offsetWidth) / 2;
  }, [current]);

  return (
    <ol className="level-road" ref={road}>
      {overview.levels.map((l) => (
        <li key={l.level} className={`level-node${l.cleared ? " is-cleared" : ""}${l.level === current && !l.cleared ? " is-current" : ""}${l.unlocked ? "" : " is-locked"}`}>
          <Link href={`/matches/level/${l.level}`} aria-current={l.level === current ? "step" : undefined}>
            <small>Level {l.level}{l.cleared ? " ✓" : ""}</small>
            <span className="level-dot"><BotEmblem club={l.emblem} big /></span>
            <strong>{l.name}</strong>
            <small>Güç {l.power.toLocaleString("tr-TR")}</small>
            {l.cardOvr ? <em>{l.cardOvr} kart</em> : null}
          </Link>
        </li>
      ))}
    </ol>
  );
}
