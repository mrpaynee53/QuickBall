"use client";

import { playSound, unlockSound } from "@/lib/sound";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";

/** Sells ONE copy of the card after a confirm step. The server decides and pays; this only asks. */
export function SellCardButton({ cardId, payout, copies }: { cardId: string; payout: number; copies: number }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sell() {
    unlockSound();
    setBusy(true);
    setError(null);
    const res = await postJson<{ payout: number }>("/api/collection/sell", { cardId });
    setBusy(false);
    setConfirming(false);
    playSound(res.ok ? "coin" : "error");
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  if (!confirming) {
    return (
      <div className="card-actions">
        <Button variant="secondary" className="btn-small" onClick={() => setConfirming(true)}>
          Sat · +{formatCoins(payout)}
        </Button>
        {error ? <p className="inline-error">{error}</p> : null}
      </div>
    );
  }
  return (
    <div className="card-actions is-open">
      <p>{copies > 1 ? "1 adet satılsın mı?" : "Kart satılsın mı?"}</p>
      <div className="row">
        <Button variant="primary" className="btn-small" disabled={busy} onClick={sell}>
          {busy ? "…" : "Evet"}
        </Button>
        <Button variant="secondary" className="btn-small" disabled={busy} onClick={() => setConfirming(false)}>
          Vazgeç
        </Button>
      </div>
    </div>
  );
}
