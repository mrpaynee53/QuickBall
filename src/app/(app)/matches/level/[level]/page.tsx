import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CardThumb } from "@/components/cards/CardThumb";
import { BotEmblem } from "@/components/campaign/BotEmblem";
import { PlayButton } from "@/components/campaign/PlayButton";
import { formatCoins } from "@/lib/format";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { BOT_CHEMISTRY, CAMPAIGN_LEVELS, parseLevel } from "@/server/modules/matches/campaign-logic";
import { bestFormation } from "@/server/modules/matches/bot-lineup";
import { getCampaignLevel } from "@/server/modules/matches/campaign-service";
import { formationLayout } from "@/server/modules/squad/formations";

import "@/components/team/team-board.css";

export const metadata: Metadata = { title: "Rakip takım" };

export const dynamic = "force-dynamic";

export default async function LevelPage({ params }: { params: Promise<{ level: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const level = parseLevel(Number((await params).level));
  if (level === null) notFound();
  const team = await getCampaignLevel(user.id, level);

  const { formation, order } = bestFormation(team.players.map((p) => p.card.positions_raw.split(" ")));
  const layout = formationLayout(formation);

  return (
    <div className="level-page">
      {level > 1 ? (
        <Link className="btn btn-secondary level-arrow is-prev" href={`/matches/level/${level - 1}`} aria-label="Önceki bot" title="Önceki bot">
          ‹
        </Link>
      ) : null}
      {level < CAMPAIGN_LEVELS ? (
        <Link className="btn btn-secondary level-arrow is-next" href={`/matches/level/${level + 1}`} aria-label="Sonraki bot" title="Sonraki bot">
          ›
        </Link>
      ) : null}
      <div className="campaign-head">
        <BotEmblem club={team.emblem} big />
        <div>
          <span className="badge">Level {team.level}{team.cleared ? " ✓" : ""}</span>
          <h1>{team.name}</h1>
          <Link href="/matches">‹ Level yolu</Link>
        </div>
      </div>

      <dl className="side-stats level-stats">
        <div><dt>Rating</dt><dd>{team.average}</dd></div>
        <div><dt>Kimya</dt><dd>{BOT_CHEMISTRY}<small>/100</small></dd></div>
        <div><dt>Takım gücü</dt><dd>{team.power}</dd><small>Yedek bonusu +{team.benchBonus}</small></div>
      </dl>

      <p>
        İlk galibiyet ödülü: <strong>{formatCoins(team.coins)} coin</strong>
        {team.cardOvr ? <> + <strong>{team.cardOvr} OVR kart</strong></> : null}
        {team.cleared ? " (alındı)" : ""}
      </p>
      <PlayButton level={team.level} unlocked={team.unlocked} remainingMs={team.remainingMs} />

      <div className="pitch" role="group" aria-label={`${team.name} ilk 11`}>
        <span className="pitch-formation" aria-hidden="true">{formation.id}</span>
        <div className="pitch-lines" aria-hidden="true" />
        {layout.map((slot) => {
          const p = team.players[order[slot.index]];
          return (
            <div key={slot.index} className="slot slot-pitch level-slot" style={{ left: `${slot.x}%`, top: `${slot.y}%` }} aria-label={`${p.card.player_name}, ${p.card.ovr}`}>
              <span className="slot-card">
                <CardThumb card={p.card} />
                <span className="slot-label">{p.card.player_name.split(" ").pop()}</span>
              </span>
              <span className="slot-foot" aria-hidden="true"><b>{slot.position}</b></span>
            </div>
          );
        })}
      </div>

      <section className="qb-bench" aria-label={`${team.name} yedekleri`}>
        <div className="qb-bench-bar"><strong>Yedekler</strong></div>
        <div className="qb-strip">
          {team.bench.map((p) => (
            <div key={p.card.card_key} className="qb-card" aria-label={`${p.card.player_name}, ${p.card.ovr}`}>
              <CardThumb card={p.card} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
