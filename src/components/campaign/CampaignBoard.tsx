"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ClubEmblem } from "@/components/cards/ClubEmblem";
import { clubEmblem, ICON_EMBLEM } from "@/components/cards/club-emblems";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { formatCountdown } from "@/server/modules/claims/claim-rules";
import type { CampaignOverview, PlayOutcome } from "@/server/modules/matches/campaign-service";
import { LiveMatch } from "./LiveMatch";
import "./campaign.css";

function Emblem({ club }: { club: string }) {
  const emblem = club === "ICON" ? ICON_EMBLEM : clubEmblem(club);
  return emblem ? <ClubEmblem emblem={emblem} title={club === "ICON" ? "Icon" : club} /> : null;
}

/** Shows the levels and the result. The server decides everything; the countdown is only a display. */
export function CampaignBoard({ overview }: { overview: CampaignOverview }) {
  const router = useRouter();
  const [selected, setSelected] = useState(() => Math.min(overview.highestCleared + 1, overview.levels.length));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<PlayOutcome | null>(null);
  // While the broadcast runs, nothing on the page may give the result away.
  const [live, setLive] = useState(false);
  const level = overview.levels[selected - 1];

  // Wait time is counted from the value the server sent.
  const [clock, setClock] = useState({ start: 0, now: 0 });
  useEffect(() => {
    const start = Date.now();
    setClock({ start, now: start });
    const timer = setInterval(() => setClock({ start, now: Date.now() }), 1000);
    return () => clearInterval(timer);
  }, [overview]);
  const left = Math.max(0, level.remainingMs - (clock.now - clock.start));

  async function play() {
    setBusy(true);
    setError(null);
    setOutcome(null);
    const res = await postJson<PlayOutcome>("/api/campaign/play", { level: level.level });
    setBusy(false);
    if (res.ok) {
      setLive(true);
      setOutcome(res.body);
    } else {
      setError(res.error);
      router.refresh();
    }
  }

  function choose(n: number) {
    setSelected(n);
    setError(null);
    setOutcome(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <section className="panel campaign-detail">
        <div className="campaign-head">
          <span className="campaign-emblem is-big"><Emblem club={level.emblem} /></span>
          <div>
            <span className="badge">Level {level.level}</span>
            <h2>{level.name}</h2>
            <p>Takım ortalaması {level.average} · Kimya 100</p>
          </div>
        </div>
        <p>
          İlk galibiyet ödülü: <strong>{formatCoins(level.coins)} coin</strong>
          {level.cardOvr ? <> + <strong>{level.cardOvr} OVR kart</strong></> : null}
          {level.cleared ? " (alındı)" : ""}
        </p>
        <details>
          <summary>Rakip kadro</summary>
          <ul className="campaign-squad">
            {level.players.map((p, i) => (
              <li key={i}><b>{p.position}</b> <span>{p.name}</span> <em>{p.ovr}</em></li>
            ))}
          </ul>
        </details>
        {error ? <div className="form-error" role="alert">{error}</div> : null}
        <Button variant="primary" block disabled={busy || live || !level.unlocked || left > 0} onClick={play}>
          {live ? "Maç oynanıyor" : busy ? "Maç hazırlanıyor…" : !level.unlocked ? "Kilitli" : left > 0 ? `Tekrar: ${formatCountdown(left)}` : "Maça çık"}
        </Button>
        <p className="campaign-note">Her denemeden sonra aynı level 1 saat kapanır. Beraberlik leveli geçirmez.</p>
      </section>

      {outcome && outcome.level === level.level ? (
        <LiveMatch outcome={outcome} onFinish={() => { setLive(false); router.refresh(); }} />
      ) : null}

      <div className="campaign-grid">
        {overview.levels.map((l) => (
          <button
            key={l.level}
            type="button"
            className={`campaign-tile${l.cleared ? " is-cleared" : ""}${l.unlocked ? "" : " is-locked"}`}
            aria-pressed={l.level === selected}
            disabled={busy || live}
            onClick={() => choose(l.level)}
          >
            <small>Level {l.level}{l.cleared ? " ✓" : ""}</small>
            <span className="campaign-emblem"><Emblem club={l.emblem} /></span>
            <strong>{l.name}</strong>
            <small>{l.average}{l.cardOvr ? ` · ${l.cardOvr} kart` : ""}</small>
          </button>
        ))}
      </div>
    </>
  );
}
