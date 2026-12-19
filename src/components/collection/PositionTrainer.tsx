"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import "./position-trainer.css";

/** Shows the positions a card can learn and sends the choice. The server checks the rules and takes the coins. */
export function PositionTrainer({ cardId, learnable, learned, price, onLearned }: { cardId: string; learnable: string[]; learned: string[]; price: number; onLearned?: () => void }) {
  const router = useRouter();
  const [choosing, setChoosing] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function learn(position: string) {
    setBusy(true);
    setMessage(null);
    const res = await postJson<{ position: string; balance: number }>("/api/collection/position", { cardId, position });
    setBusy(false);
    if (!res.ok) {
      setMessage({ ok: false, text: res.error });
      router.refresh();
      return;
    }
    setMessage({ ok: true, text: `${res.body.position} pozisyonu öğrenildi.` });
    setChoosing(false);
    setPicked(null);
    router.refresh();
    onLearned?.();
  }

  return (
    <div className="position-trainer">
      {learned.length > 0 ? <p className="position-note">Öğrenilen pozisyonlar: {learned.join(" · ")}</p> : null}
      {message ? (
        <div className={message.ok ? "form-success" : "form-error"} role="status">
          {message.text}
        </div>
      ) : null}

      {picked ? (
        <div className="position-confirm">
          <p>
            {picked} pozisyonu {formatCoins(price)} coin karşılığında kalıcı olarak öğrenilsin mi? Mevcut pozisyonlar silinmez.
          </p>
          <div className="position-options">
            <Button variant="primary" className="btn-small" disabled={busy} onClick={() => void learn(picked)}>
              {busy ? "…" : "Evet, öğren"}
            </Button>
            <Button variant="secondary" className="btn-small" disabled={busy} onClick={() => setPicked(null)}>
              Vazgeç
            </Button>
          </div>
        </div>
      ) : choosing ? (
        <div className="position-confirm">
          <p>Öğrenmek istediğin pozisyonu seç ({formatCoins(price)} coin):</p>
          <div className="position-options">
            {learnable.map((p) => (
              <Button key={p} variant="primary" className="btn-small" onClick={() => setPicked(p)}>
                {p}
              </Button>
            ))}
            <Button variant="secondary" className="btn-small" onClick={() => setChoosing(false)}>
              Vazgeç
            </Button>
          </div>
        </div>
      ) : learnable.length > 0 ? (
        <Button variant="secondary" onClick={() => setChoosing(true)}>
          Pozisyon değiştir
        </Button>
      ) : (
        <p className="position-note">Bu kartın öğrenebileceği yeni pozisyon yok.</p>
      )}
    </div>
  );
}
