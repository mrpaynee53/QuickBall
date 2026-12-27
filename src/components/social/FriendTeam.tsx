"use client";

import Link from "next/link";
import { MatchTurf, projectX } from "@/components/pitch/MatchTurf";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { RecordView, keeperRows } from "@/components/cards/RecordView";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { ClubBadge } from "@/components/club/ClubBadge";
import { Button } from "@/components/ui/Button";
import { squadPower } from "@/lib/squad-power";
import { teamChemistry } from "@/lib/chemistry";
import type { FriendProfile } from "@/server/modules/social/friend-profile";
import "@/components/team/team-board.css";

type Entry = FriendProfile["bench"][number];

/** A friend's squad, look only: a tap opens the card and its match record. Nothing can be changed. */
export function FriendTeam({ profile }: { profile: FriendProfile }) {
  const [open, setOpen] = useState<Entry | null>(null);
  const chemistry = teamChemistry(profile.pitch);
  const { power: score, bench: bench5 } = squadPower(profile.pitch.map(s => s.entry?.card.power ?? 0),
    profile.bench.map(e => e.card.power ?? 0), chemistry.total);
  const power = profile.average === null ? null : score.toFixed(1);

  const safeWidth = Math.min(22, ...profile.pitch.flatMap(a => profile.pitch
    .filter(b => a.y === b.y && b.x > a.x)
    .map(b => (projectX(b.x,b.y) - projectX(a.x,a.y)) * .94)));
  const cardIn = (e: Entry, position?: string) => (
    <span className="slot-card">
      <PlayerCard squad card={position ? { ...e.card, shown_position: position } : e.card} />

    </span>
  );

  return (
    <div className="squad is-board qb-friend">
      <aside className="squad-side">
        <Link className="btn btn-secondary btn-small" href="/social">‹ Sosyal</Link>
        <ClubBadge logo={profile.clubLogo} size={72} />
        <h1>{profile.clubName ?? "Takım"}</h1>
        <p>{profile.displayName} · @{profile.username}</p>
        <dl className="side-stats">
          <div><dt>Rating</dt><dd>{profile.average ?? "–"}</dd></div>
          <div><dt>Kimya</dt><dd>{chemistry.total}<small>/100</small></dd></div>
          <div><dt>Takım gücü</dt><dd>{power ?? "–"}</dd><small>Yedek bonusu +{bench5}</small></div>
          <div><dt>Kadro</dt><dd>{profile.filled}<small>/11</small></dd></div>
        </dl>
        <progress value={chemistry.total} max={100} aria-label="Kimya" />
        <Link className="btn btn-primary btn-small" href={`/social/${profile.username}?view=matches`}>Maç geçmişi</Link>
        <p>Formasyon: {profile.formation}</p>
      </aside>

      <div className="pitch" role="group" aria-label="Saha" style={{ "--rows": new Set(profile.pitch.map(s => s.y)).size, "--safe-width": safeWidth + "cqw" } as CSSProperties}>
        <MatchTurf />
        <svg className="chem-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {chemistry.links.map((l) => <line key={`${l.a.index}-${l.b.index}`} className={`chem-${l.value ?? "none"}`} x1={projectX(l.a.x,l.a.y)} y1={l.a.y} x2={projectX(l.b.x,l.b.y)} y2={l.b.y} vectorEffect="non-scaling-stroke" />)}
        </svg>
        {profile.pitch.map((s) => {
          const e = s.entry;
          const style = { left: `${projectX(s.x,s.y)}%`, "--y": s.y } as CSSProperties;
          return e ? (
            <button key={s.index} type="button" className={`slot slot-pitch fit-${e.fit}`} style={style} aria-label={e.card.player_name} onClick={() => setOpen(e)}>
              {cardIn(e, e.fit === "exact" ? s.position : undefined)}
              <span className="slot-foot" aria-hidden="true"><b>{s.position}</b></span>
            </button>
          ) : (
            <div key={s.index} className="slot slot-pitch" style={style}>
              <span className="slot-empty"><small>{s.position}</small></span>
            </div>
          );
        })}
      </div>

      {profile.bench.length > 0 ? (
        <section className="qb-bench" aria-label="Yedekler">
          <div className="qb-bench-bar"><strong>Yedekler</strong></div>
          <div className="qb-strip">
            {profile.bench.map((e,i) => (
              <button key={i} type="button" className="slot qb-card" aria-label={e.card.player_name} onClick={() => setOpen(e)}>
                {cardIn(e)}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {open ? <CardView entry={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function CardView({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const { card, stat, positions } = entry;
  const rows: [string, string | number][] = [
    ["Oyuncu", card.player_name],
    ["OVR", card.ovr],
    ["Güç", String(card.power) + (card.estimated ? " (tahmini)" : "")],
    ["Pozisyon", positions.join(" ")],
    ["Ülke", card.country || "-"],
    ["Kulüp", card.club || "-"],
    ["Lig", card.league || "-"],
    ["Oynadığı maç", stat.matches],
    ...(positions.includes("GK") ? keeperRows(stat) : []),
    ["Gol", stat.goals],
    ["Asist", stat.assists],
    ["Sarı kart", stat.yellowCards],
    ["Kırmızı kart", stat.redCards],
  ];

  return (
    <dialog ref={dialog} className="card-dialog" onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="card-dialog-body">
        <div className="card-dialog-card"><PlayerCard card={card} attributes={card.attributes} /></div>
        <RecordView rows={rows} />
        <Button variant="secondary" onClick={() => dialog.current?.close()}>Kapat</Button>
      </div>
    </dialog>
  );
}
