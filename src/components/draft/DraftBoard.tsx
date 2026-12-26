"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { DRAFT_COINS, DRAFT_ENTRY, DRAFT_ROUNDS } from "@/server/modules/draft/draft-logic";
import type { DraftState } from "@/server/modules/draft/service";

export function DraftBoard({ state }: { state: DraftState }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = state.run;

  async function send(action: string, value?: string) {
    setBusy(true);
    setError(null);
    const res = await postJson<{ matchId?: string }>("/api/draft", { action, value });
    setAsking(false);
    if (!res.ok) setError(res.error);
    else if (res.body.matchId) return router.push(`/draft/match/${res.body.matchId}`);
    router.refresh();
    setBusy(false);
  }

  return (
    <section className="panel">
      {error ? <div className="form-error" role="alert">{error}</div> : null}

      {!run ? (
        <>
          <p>Giriş {formatCoins(DRAFT_ENTRY)} coin. Ödül, draft bitince verilir:</p>
          <ul>
            {DRAFT_COINS.map((c, wins) => (
              <li key={wins}>
                {wins} galibiyet: {c ? `${formatCoins(c)} coin` : "ödül yok"}
                {wins === DRAFT_ROUNDS ? " + Gold Pack" : ""}
              </li>
            ))}
          </ul>
          {state.waitMs > 0 ? (
            <p>Yeni draft {Math.ceil(state.waitMs / 60000)} dakika sonra açılacak. Sayfayı yenile.</p>
          ) : asking ? (
            <>
              <p>{formatCoins(DRAFT_ENTRY)} coin ödenecek. Emin misin?</p>
              <Button variant="primary" disabled={busy} onClick={() => void send("start")}>Evet, başla</Button>{" "}
              <Button variant="secondary" disabled={busy} onClick={() => setAsking(false)}>Vazgeç</Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => setAsking(true)}>Draft’a gir</Button>
          )}
        </>
      ) : null}

      {run?.status === "FORMATION" ? (
        <>
          <h2>Formasyon seç</h2>
          {run.formations.map((f) => (
            <Button key={f} variant="secondary" block disabled={busy} onClick={() => void send("formation", f)}>{f}</Button>
          ))}
        </>
      ) : null}

      {run && run.formation ? <p>{run.formation} · Kimya {run.chemistry} · Galibiyet {run.wins}/{DRAFT_ROUNDS}</p> : null}

      {run?.status === "PICKING" ? (
        <>
          <h2>{run.pickLabel} ({run.picked + 1}/16)</h2>
          <div className="card-grid">
            {run.options.map((card) => (
              <PlayerCard key={card.card_key} card={card} onClick={() => { if (!busy) void send("pick", card.card_key); }} />
            ))}
          </div>
        </>
      ) : null}

      {run?.status === "PLAYING" ? (
        <Button variant="primary" block disabled={busy} onClick={() => void send("play")}>{run.wins + 1}. maçı oyna</Button>
      ) : null}

      {run?.status === "ENDED" ? (
        <>
          <h2>Draft bitti: {run.wins} galibiyet</h2>
          <Button variant="primary" block disabled={busy} onClick={() => void send("claim")}>
            Ödülünü al: {formatCoins(DRAFT_COINS[run.wins])} coin{run.wins === DRAFT_ROUNDS ? " + Gold Pack" : ""}
          </Button>
        </>
      ) : null}

      {state.lastMatchId ? <p><Link href={`/draft/match/${state.lastMatchId}`}>Son draft maçını izle</Link></p> : null}

      {run && run.picked > 0 ? (
        <>
          <h3>Kadron</h3>
          <ol>
            {run.squad.map((s, i) => (
              <li key={i}>{s.position}: {s.card ? `${s.card.player_name} (${s.card.ovr})` : "—"}</li>
            ))}
          </ol>
        </>
      ) : null}
    </section>
  );
}
