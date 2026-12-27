"use client";

import { useEffect, useRef, useState } from "react";
import { RecordView, keeperRows } from "@/components/cards/RecordView";
import { PlayerCard } from "@/components/cards/PlayerCard";
import type { QuickballCardData } from "@/components/cards/card-types";
import { CardUpgrader } from "@/components/collection/CardUpgrader";
import { PositionTrainer } from "@/components/collection/PositionTrainer";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { sellValueOrNull } from "@/server/modules/economy/economy-logic";
import type { CardDetail } from "@/server/modules/inventory/card-detail";

/**
 * The same card window as in the Collection, opened from the Team screen: the card, its details and match record,
 * sell, learn a position, and the squad actions (take out, swap). It only shows and asks; the server decides.
 */
export function CardDetailDialog({ card, inSquadSlot, busy, onClose, onSell, onRemove, onSwap, number, onNumber }: {
  card: QuickballCardData;
  /** True when the card sits in a squad slot (then "Çıkar" is offered). */
  inSquadSlot: boolean;
  busy: boolean;
  onClose: () => void;
  onSell: (cardId: string) => void;
  onRemove: () => void;
  onSwap: () => void;
  /** Current shirt number; only for a card in the squad. */
  number?: number;
  onNumber: (number: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<CardDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [confirmSell, setConfirmSell] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const res = await fetch(`/api/cards/detail?${new URLSearchParams({ cardId: card.card_key })}`, { signal: controller.signal });
        const body = (await res.json().catch(() => null)) as (CardDetail & { error?: string }) | null;
        if (!res.ok || !body) {
          setError(body?.error ?? "Kart bilgisi yüklenemedi.");
          return;
        }
        setDetail(body);
        setError(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Sunucuya ulaşılamadı.");
      }
    })();
    return () => controller.abort();
  }, [card.card_key, reload]);

  const value = sellValueOrNull(detail?.sellOvr ?? card.ovr);
  const stat = detail?.stat;
  const dash = (v: string | null | undefined) => v || "-";
  const rows: [string, string][] = [
    ["Oyuncu", card.player_name],
    ["OVR", String(card.ovr)],
    ["Pozisyon", detail ? detail.positions.join(" ") : card.positions_raw],
    ["Ülke", dash(card.country)],
    ["Kulüp", dash(card.club)],
    ["Lig", dash(card.league)],
    ["Adet", detail ? String(detail.copies) : "…"],
    ["Satış değeri", value !== null ? formatCoins(value) : "Satılamaz"],
    ["Oynadığı maç", stat ? String(stat.matches) : "…"],
    ...((detail?.positions ?? card.positions_raw.split(" ")).includes("GK") ? keeperRows(stat) : []),
    ["Gol", stat ? String(stat.goals) : "…"],
    ["Asist", stat ? String(stat.assists) : "…"],
    ["Sarı kart", stat ? String(stat.yellowCards) : "…"],
    ["Kırmızı kart", stat ? String(stat.redCards) : "…"],
  ];

  return (
    <dialog ref={dialog} className="card-dialog" onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="card-dialog-body">
        <div className="card-dialog-card">
          <PlayerCard card={card} attributes={card.attributes} />
        </div>
        <RecordView rows={rows} />
        {error ? (
          <div className="form-error" role="alert">
            {error}
          </div>
        ) : null}

        {inSquadSlot && number !== undefined ? (
          <details className="qb-shirt">
          <summary>Forma numarası · {number}</summary>
          <form
            key={number}
            className="shirt-form"
            onSubmit={(e) => {
              e.preventDefault();
              onNumber(Number(new FormData(e.currentTarget).get("number")));
            }}
          >
            <label htmlFor="shirt-number">Forma numarası</label>
            <input id="shirt-number" name="number" type="number" inputMode="numeric" min={1} max={99} defaultValue={number} required />
            <Button variant="secondary" type="submit" className="btn-small" disabled={busy}>Kaydet</Button>
          </form>
          </details>
        ) : null}

        <div className="card-dialog-actions">
          {confirmSell ? (
            <>
              <p>{detail && detail.copies > 1 ? "1 adet satılsın mı? Fazla kopyan varsa önce o satılır." : "Kart satılsın mı?"}</p>
              <div className="row">
                <Button variant="primary" className="btn-small" disabled={busy} onClick={() => onSell(card.card_key)}>
                  Evet, sat
                </Button>
                <Button variant="secondary" className="btn-small" onClick={() => setConfirmSell(false)}>
                  Vazgeç
                </Button>
              </div>
            </>
          ) : (
            <div className="row">
              <Button variant="primary" className="btn-small" disabled={busy || value === null} onClick={() => setConfirmSell(true)}>
                {value === null ? "Satılamaz" : `Sat +${formatCoins(value)}`}
              </Button>
              {inSquadSlot ? (
                <Button variant="secondary" className="btn-small" disabled={busy} onClick={onRemove}>
                  Çıkar
                </Button>
              ) : null}
              <Button variant="secondary" className="btn-small" disabled={busy} onClick={onSwap}>
                Yer değiştir
              </Button>
            </div>
          )}
        </div>

        {detail ? (
          <PositionTrainer cardId={card.card_key} learnable={detail.learnable} learned={detail.learned} price={detail.price} onLearned={() => setReload((n) => n + 1)} />
        ) : null}

        <CardUpgrader cardId={card.card_key} onDone={() => dialog.current?.close()} />

        <Button variant="secondary" onClick={() => dialog.current?.close()}>
          Kapat
        </Button>
      </div>
    </dialog>
  );
}
