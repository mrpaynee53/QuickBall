import { levelLabel } from "@/server/modules/matches/prestige";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CardThumb } from "@/components/cards/CardThumb";
import { BotEmblem } from "@/components/campaign/BotEmblem";
import { PlayButton } from "@/components/campaign/PlayButton";
import { StadiumPitch, onPitch } from "@/components/pitch/StadiumPitch";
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

  if (!team) redirect("/matches/career");
  const { formation, order } = bestFormation(team.players.map((p) => p.card.positions_raw.split(" ")));
  const layout = formationLayout(formation);

  return (
    <div className="level-page">
      {level > 1 ? (
        <Link className="btn btn-secondary level-arrow is-prev" href={`/matches/level/${level - 1}`} aria-label="Önceki bot" title="Önceki bot">
          ‹
        </Link>
      ) : null}
      {level < CAMPAIGN_LEVELS && (level !== 50 || team.cleared) ? (
        <Link className="btn btn-secondary level-arrow is-next" href={`/matches/level/${level + 1}`} aria-label="Sonraki bot" title="Sonraki bot">
          ›
        </Link>
      ) : null}
      <div className="campaign-head">
        <BotEmblem club={team.emblem} big />
        <div>
          <span className="badge">{levelLabel(team.level)}{team.entry && " · +3 OVR"}{team.cleared ? " ✓" : ""}</span>
          <h1>{team.name}</h1>
          <Link href={team.entry ? "/matches/career?bolum=2" : "/matches/career?bolum=1"}>‹ Level yolu</Link>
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
      {team.entry && (
        <div className="next-facts">
          <b className={team.entry.met ? "" : "is-gold"}>İlk 11 · {team.entry.label} · {team.entry.count}/{team.entry.needed} {team.entry.met && "✓"}</b>
          <Link href="/team">Kadroyu düzenle ›</Link>
        </div>
      )}
      {team.entry && !team.entry.met && team.unlocked
        ? <p>Maça başlamak için ilk 11 şartını tamamla. Yedekler sayılmaz.</p>
        : <PlayButton level={team.level} unlocked={team.unlocked} remainingMs={team.remainingMs} />}

      <StadiumPitch label={`${team.name} ilk 11`} formation={formation.id}>
        {layout.map((slot) => {
          const p = team.players[order[slot.index]];
          const at = onPitch(slot.x, slot.y);
          return (
            <div key={slot.index} className="stadium-slot" style={{ left: `${at.x}%`, top: `${at.y}%` }} aria-label={`${p.card.player_name}, ${p.card.ovr}`}>
              <CardThumb card={p.card} />
              <span className="stadium-pos">{slot.position}</span>
            </div>
          );
        })}
      </StadiumPitch>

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
