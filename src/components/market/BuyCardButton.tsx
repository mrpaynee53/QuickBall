"use client";

import "./market.css";
import { playSound, unlockSound } from "@/lib/sound";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";

/** Buys ONE copy after a confirm step. The server checks the balance and takes the coins; this only asks. */
export function BuyCardButton({ cardId, price, canAfford }: { cardId: string; price: number; canAfford: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function buy() {
    unlockSound();
    setBusy(true);
    setMessage(null);
    const res = await postJson<{ price: number }>("/api/market/buy", { cardId });
    setBusy(false);
    setConfirming(false);
    playSound(res.ok ? "coin" : "error");
    setMessage(res.ok ? { ok: true, text: "Koleksiyonuna eklendi." } : { ok: false, text: res.error });
    router.refresh();
  }

  return (
    <div className="market-buy">
      {confirming ? (
        <div className="row">
          <Button variant="primary" className="btn-small" disabled={busy} onClick={buy}>
            {busy ? "…" : "Onayla"}
          </Button>
          <Button variant="secondary" className="btn-small" disabled={busy} onClick={() => setConfirming(false)}>
            Vazgeç
          </Button>
        </div>
      ) : (
        <Button variant="primary" className="btn-small btn-block" disabled={!canAfford} onClick={() => setConfirming(true)}>
          {canAfford ? `Satın al · ${formatCoins(price)}` : `Yetersiz · ${formatCoins(price)}`}
        </Button>
      )}
      {message ? <p className={message.ok ? "market-ok" : "inline-error"} role="status">{message.text}</p> : null}
    </div>
  );
}
