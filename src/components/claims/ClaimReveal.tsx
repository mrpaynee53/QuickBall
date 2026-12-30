"use client";

import { useEffect, useRef, useState } from "react";
import { CardThumb } from "@/components/cards/CardThumb";
import type { QuickballCardData } from "@/components/cards/card-types";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import "./claim-reveal.css";

export type RevealItem = { userCardId: string; card: QuickballCardData; sellValue: number | null; decision: "open" | "kept" | "sold" };

/** Big card screen right after a claim. It only shows and asks; the panel talks to the server. */
export function ClaimReveal({ items, busy, error, onKeep, onSell, onKeepAll, onSellAll, onClose }: {
  items: RevealItem[];
  busy: boolean;
  error: string | null;
  onKeep: (id: string) => void;
  onSell: (id: string) => void;
  onKeepAll: () => void;
  onSellAll: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const many = items.length > 1;
  const open = items.filter((i) => i.decision === "open");
  const sellable = open.filter((i) => i.sellValue !== null);
  const total = sellable.reduce((sum, i) => sum + (i.sellValue ?? 0), 0);

  return (
    <dialog ref={ref} className={`claim-reveal${many ? " is-many" : ""}`} aria-label="Claim kartları" onClose={onClose}>
      <div className="cr-body">
        <ul className="cr-cards">
          {items.map((item, i) => (
            <li key={item.userCardId} className={`cr-item is-${item.decision}`} style={{ animationDelay: `${i * 0.18}s` }}>
              <div role="img" aria-label={`${item.card.player_name}, ${item.card.ovr}`}>
                <CardThumb card={item.card} attributes={item.card.attributes} />
              </div>
              {item.decision === "open" ? (
                <div className="cr-actions">
                  <Button variant="primary" className="btn-small" disabled={busy} onClick={() => onKeep(item.userCardId)}>
                    Tut
                  </Button>
                  <Button variant="secondary" className="btn-small" disabled={busy || item.sellValue === null} onClick={() => onSell(item.userCardId)}>
                    {item.sellValue === null ? "Satılamaz" : `Sat +${formatCoins(item.sellValue)}`}
                  </Button>
                </div>
              ) : (
                <p className="cr-decided">{item.decision === "kept" ? "Koleksiyonda" : "Satıldı"}</p>
              )}
            </li>
          ))}
        </ul>
        {error ? <div className="form-error" role="alert">{error}</div> : null}
        <div className="cr-foot">
          {open.length === 0 ? (
            <Button variant="primary" onClick={onClose}>Devam</Button>
          ) : many ? (
            <>
              <Button variant="primary" disabled={busy} onClick={onKeepAll}>Hepsini tut</Button>
              <Button variant="secondary" disabled={busy || sellable.length === 0} onClick={() => (confirming ? (setConfirming(false), onSellAll()) : setConfirming(true))}>
                {busy ? "Bekle…" : `${confirming ? "Emin misin?" : "Hepsini sat"} +${formatCoins(total)}`}
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
