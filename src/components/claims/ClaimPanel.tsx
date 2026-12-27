"use client";

import { playSound, unlockSound } from "@/lib/sound";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ClaimReveal } from "./ClaimReveal";
import type { QuickballCardData } from "@/components/cards/card-types";
import { Button } from "@/components/ui/Button";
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
      {ready ? (
        <div className={info.kind === "bulk" ? "claim-stack multi" : "claim-stack"} role="img" aria-label={info.title + " · " + info.text}>
          {info.kind === "bulk" && <><i /><i /><i /><i /></>}
          <i>QB</i><b>{info.kind === "bulk" ? "×5" : "×1"}</b>
        </div>
      ) : <><strong>{info.title}</strong><p>{info.text}</p></>}
      {ready ? (
        <Button variant="primary" aria-label={info.title + " · Ödülü al"} disabled={busy !== null} onClick={onClaim}>
          {busy === info.kind ? "Açılıyor…" : "Ödülü al"}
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

export function ClaimPanel({ claims }: { claims: ClaimInfo[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [received, setReceived] = useState<Received[]>([]);
  // Cards of the claim just made: shown big on top of the page.
  const [showing, setShowing] = useState<string[]>([]);
  async function claim(kind: ClaimKind) {
    unlockSound();
    setBusy(kind);
    setError(null);
    const res = await postJson<{ cards: Omit<Received, "decision" | "kind">[] }>("/api/claims/claim", { kind });
    setBusy(null);
    if (!res.ok) {
      setError(res.error);
      router.refresh();
      return;
    }
    playSound("reveal");
    const fresh: Received[] = res.body.cards.map((c) => ({ ...c, kind, decision: "open" }));
    // Cards are shown once, in the reveal only. They are already in the collection.
    setReceived(fresh);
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
    for (const item of shown) {
      if (item.decision !== "open" || item.sellValue === null) continue;
      if (!(await sell(indexOf(item.userCardId)))) return;
    }
  }

  function keepShown() {
    setReceived((list) => list.map((c) => (showing.includes(c.userCardId) && c.decision === "open" ? { ...c, decision: "kept" } : c)));
    setShowing([]);
  }

  return (
    <section className="panel claim-panel" aria-label="Ücretsiz kartlar">
      <div className="panel-head">
        <h2>Ücretsiz kartlar</h2>
        <span className="panel-note">Otomatik yenilenir</span>
      </div>
      {error ? (
        <div className="form-error" role="alert">
          {error}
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

    </section>
  );
}
