"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CardThumb } from "@/components/cards/CardThumb";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { ClubBadge } from "@/components/club/ClubBadge";
import { Button } from "@/components/ui/Button";
import { benchBonus } from "@/lib/bench-bonus";
import { teamChemistry } from "@/lib/chemistry";
import type { FriendProfile } from "@/server/modules/social/friend-profile";
import "@/components/team/team-board.css";

type Entry = FriendProfile["bench"][number];

/** A friend's squad, look only: a tap opens the card and its match record. Nothing can be changed. */
export function FriendTeam({ profile }: { profile: FriendProfile }) {
  const [open, setOpen] = useState<Entry | null>(null);
  const chemistry = teamChemistry(profile.pitch);
  const bench5 = benchBonus(profile.bench.map((e) => e.card.ovr));
  const power = profile.average === null ? null : (profile.average + chemistry.total / 10 + bench5).toFixed(1);

  const cardIn = (e: Entry, position?: string) => (
    <span className="slot-card">
      <CardThumb card={position ? { ...e.card, shown_position: position } : e.card} />
      <span className="slot-label">{e.card.player_name.split(" ").pop()}</span>
    </span>
  );

  return (
    <div className="squad">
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
        <p>Formasyon: {profile.formation}</p>
      </aside>

      <div className="pitch" role="group" aria-label="Saha">
        <span className="pitch-formation" aria-hidden="true">{profile.formation}</span>
        <div className="pitch-lines" aria-hidden="true" />
        <svg className="chem-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {chemistry.links.map((l) => <line key={`${l.a.index}-${l.b.index}`} className={`chem-${l.value ?? "none"}`} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} vectorEffect="non-scaling-stroke" />)}
        </svg>
        {profile.pitch.map((s) => {
          const e = s.entry;
          const style = { left: `${s.x}%`, top: `${s.y}%` };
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
            {profile.bench.map((e) => (
              <button key={e.card.card_key} type="button" className="slot qb-card" aria-label={e.card.player_name} onClick={() => setOpen(e)}>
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
    ["Pozisyon", positions.join(" ")],
    ["Ülke", card.country || "-"],
    ["Kulüp", card.club || "-"],
    ["Lig", card.league || "-"],
    ["Oynadığı maç", stat.matches],
    ["Gol", stat.goals],
    ["Asist", stat.assists],
    ["Sarı kart", stat.yellowCards],
    ["Kırmızı kart", stat.redCards],
  ];

  return (
    <dialog ref={dialog} className="card-dialog" onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="card-dialog-body">
        <div className="card-dialog-card"><PlayerCard card={card} /></div>
        <dl className="profile-list">
          {rows.map(([label, v]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <Button variant="secondary" onClick={() => dialog.current?.close()}>Kapat</Button>
      </div>
    </dialog>
  );
}
