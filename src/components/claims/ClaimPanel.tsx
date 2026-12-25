"use client";

import { playSound, unlockSound } from "@/lib/sound";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ClaimReveal } from "./ClaimReveal";
import { PlayerCard } from "@/components/cards/PlayerCard";
import type { QuickballCardData } from "@/components/cards/card-types";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { formatCountdown, type ClaimKind } from "@/server/modules/claims/claim-rules";

/** remainingMs is 0 when the claim is ready. The server decides; the countdown is only a display. */
export type ClaimInfo = { kind: ClaimKind; title: string; text: string; remainingMs: number };

type Received = {
  kind: ClaimKind;
  userCardId: string;
  cardId: string;
  sellValue: number | null;
  card: QuickballCardData;
  decision: "open" | "kept" | "sold";
};

/** Milliseconds left, counted on this device from the value the server sent. The server still decides. */
function useRemaining(remainingMs: number): number {
  const [target, setTarget] = useState(() => Date.now() + remainingMs);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setTarget(Date.now() + remainingMs);
    setNow(Date.now());
  }, [remainingMs]);
  useEffect(() => {
    if (remainingMs <= 0) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [remainingMs]);
  return Math.max(0, target - now);
}

function ClaimBox({ info, busy, onClaim }: { info: ClaimInfo; busy: string | null; onClaim: () => void }) {
  const left = useRemaining(info.remainingMs);
  const ready = info.remainingMs <= 0 || left <= 0;
  return (
    <div className={`claim-box${ready ? " is-ready" : ""}`}>
      <strong>{info.title}</strong>
      <p>{info.text}</p>
      {ready ? (
        <Button variant="primary" disabled={busy !== null} onClick={onClaim}>
          {busy === info.kind ? "Açılıyor…" : "Claim"}
        </Button>
      ) : (
        <>
          <span className="claim-time">{formatCountdown(left)}</span>
          <Button variant="secondary" disabled>
            Bekle
          </Button>
        </>
      )}
    </div>
  );
}

export function ClaimPanel({ claims, userId }: { claims: ClaimInfo[]; userId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [received, setReceived] = useState<Received[]>([]);
  const [restored, setRestored] = useState(false);
  // Cards of the claim just made: shown big on top of the page.
  const [showing, setShowing] = useState<string[]>([]);
  const storageKey = `qb_claims_${userId}`;

  // The claimed cards stay on screen across page changes and reloads.
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(saved)) setReceived(saved as Received[]);
    } catch {}
    setRestored(true);
  }, [storageKey]);
  useEffect(() => {
    if (!restored) return;
    try { localStorage.setItem(storageKey, JSON.stringify(received)); } catch {}
  }, [restored, received, storageKey]);
  async function claim(kind: ClaimKind) {
    unlockSound();
    setBusy(kind);
    setError(null);
    setNotice(null);
    const res = await postJson<{ cards: Omit<Received, "decision" | "kind">[] }>("/api/claims/claim", { kind });
    setBusy(null);
    if (!res.ok) {
      setError(res.error);
      router.refresh();
      return;
    }
    playSound("reveal");
    const fresh: Received[] = res.body.cards.map((c) => ({ ...c, kind, decision: "open" }));
    // Undecided cards pile up: a new claim never removes older ones. Decided ones are cleared.
    setReceived((list) => [...list.filter((c) => c.decision === "open"), ...fresh]);
    setShowing(fresh.map((c) => c.userCardId));
    router.refresh();
  }

  async function sell(index: number): Promise<boolean> {
    const item = received[index];
    setBusy(item.userCardId);
    setError(null);
    const res = await postJson<{ payout: number }>("/api/collection/sell", { cardId: item.cardId });
    setBusy(null);
    if (!res.ok) {
      setError(res.error);
      router.refresh();
      return false;
    }
    setReceived((list) => list.map((c, i) => (i === index ? { ...c, decision: "sold" } : c)));
    playSound("coin");
    setNotice(`Kart satıldı: +${formatCoins(res.body.payout)} coin.`);
    router.refresh();
    return true;
  }

  function keep(index: number) {
    // The card is already in the collection; Keep only closes the choice on screen.
    setReceived((list) => list.map((c, i) => (i === index ? { ...c, decision: "kept" } : c)));
  }

  const shown = received.filter((c) => showing.includes(c.userCardId));
  const indexOf = (id: string) => received.findIndex((c) => c.userCardId === id);

  // One sale per claimed copy, so older copies of the same card are never sold with it.
  async function sellShown() {
    let total = 0;
    for (const item of shown) {
      if (item.decision !== "open" || item.sellValue === null) continue;
      if (!(await sell(indexOf(item.userCardId)))) return;
      total += item.sellValue;
    }
    setNotice(`Kartlar satıldı: +${formatCoins(total)} coin.`);
  }

  function keepShown() {
    setReceived((list) => list.map((c) => (showing.includes(c.userCardId) && c.decision === "open" ? { ...c, decision: "kept" } : c)));
    setShowing([]);
  }

  const allDecided = received.length > 0 && received.every((c) => c.decision !== "open");

  return (
    <section className="panel claim-panel" aria-label="Ücretsiz claim">
      <div className="panel-head">
        <h2>Ücretsiz kartlar</h2>
        <span className="panel-note">Otomatik yenilenir</span>
      </div>
      {error ? (
        <div className="form-error" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="form-success" role="status">
          {notice}
        </div>
      ) : null}
      <div className="claim-grid">
        {claims.map((c) => (
          <ClaimBox key={c.kind} info={c} busy={busy} onClaim={() => claim(c.kind)} />
        ))}
      </div>

      {shown.length > 0 ? (
        <ClaimReveal
          items={shown}
          busy={busy !== null}
          error={error}
          onKeep={(id) => keep(indexOf(id))}
          onSell={(id) => void sell(indexOf(id))}
          onKeepAll={keepShown}
          onSellAll={() => void sellShown()}
          onClose={() => setShowing([])}
        />
      ) : null}

      {received.length > 0 ? (
        <div className="claim-results">
          <p className="claim-hint">Kartlar koleksiyonuna eklendi. İstersen sat, istersen tut.</p>
          <div className="claim-cards">
            {received.map((r, i) => (
              <div key={r.userCardId} className="claim-card">
                <PlayerCard card={r.card} />
                {r.decision === "open" ? (
                  <div className="claim-card-actions">
                    <Button variant="primary" className="btn-small" disabled={busy !== null} onClick={() => keep(i)}>
                      Tut
                    </Button>
                    <Button variant="secondary" className="btn-small" disabled={busy !== null || r.sellValue === null} onClick={() => sell(i)}>
                      {r.sellValue === null ? "Satılamaz" : `Sat +${formatCoins(r.sellValue)}`}
                    </Button>
                  </div>
                ) : (
                  <p className="claim-decided">{r.decision === "kept" ? "Koleksiyonda" : "Satıldı"}</p>
                )}
              </div>
            ))}
          </div>
          {allDecided ? (
            <Button variant="secondary" onClick={() => setReceived([])}>
              Kapat
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
