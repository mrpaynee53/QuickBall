"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";

type Item = { id: string; count: number; value: number | null; card: ReactNode; action: ReactNode };
type Pending = { mode: "selected" | "duplicates"; cardIds: string[]; count: number; payout: number };

/** Card grid with "select and sell" and "sell duplicates". The server counts, decides and pays. */
export function BulkSell({ items }: { items: Item[] }) {
  const router = useRouter();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const sellable = items.filter((i) => i.value !== null);
  // Only cards on the current page: a selection from another page is never sold unseen.
  const chosen = selected.filter((id) => sellable.some((i) => i.id === id));

  function reset() {
    setSelecting(false);
    setSelected([]);
    setPending(null);
  }

  async function send(mode: Pending["mode"], cardIds: string[], expected: Pending | null) {
    setBusy(true);
    setMessage(null);
    const res = await postJson<{ count: number; payout: number }>("/api/collection/sell-bulk", {
      mode,
      cardIds,
      expected: expected ? { count: expected.count, payout: expected.payout } : null,
    });
    setBusy(false);
    if (!res.ok) {
      setPending(null);
      setMessage(res.error);
    } else if (expected) {
      reset();
      setMessage(`${res.body.count} kart satıldı · +${formatCoins(res.body.payout)}`);
      router.refresh();
    } else if (res.body.count === 0) {
      setMessage("Satılacak kart yok.");
    } else {
      setPending({ mode, cardIds, ...res.body });
    }
  }

  return (
    <>
      <div className="bulk-bar">
        {pending ? (
          <>
            <strong>
              {pending.count} kart satılsın mı? +{formatCoins(pending.payout)}
            </strong>
            <Button variant="primary" className="btn-small" disabled={busy} onClick={() => send(pending.mode, pending.cardIds, pending)}>
              Evet, sat
            </Button>
            <Button variant="secondary" className="btn-small" disabled={busy} onClick={() => setPending(null)}>
              Vazgeç
            </Button>
          </>
        ) : selecting ? (
          <>
            <span>{chosen.length} kart seçildi (tüm kopyaları satılır)</span>
            <Button variant="secondary" className="btn-small" onClick={() => setSelected(sellable.map((i) => i.id))}>
              Sayfadakilerin hepsi
            </Button>
            <Button variant="primary" className="btn-small" disabled={busy || chosen.length === 0} onClick={() => send("selected", chosen, null)}>
              Seçilenleri sat
            </Button>
            <Button variant="secondary" className="btn-small" onClick={reset}>
              Kapat
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" className="btn-small" onClick={() => setSelecting(true)}>
              Toplu sat
            </Button>
            <Button variant="secondary" className="btn-small" disabled={busy} onClick={() => send("duplicates", [], null)}>
              Fazla kopyaları sat
            </Button>
          </>
        )}
        {message ? <span role="status">{message}</span> : null}
      </div>
      <div className="card-grid">
        {items.map((item) => {
          const on = chosen.includes(item.id);
          return (
            <div key={item.id} className={`card-slot${on ? " is-selected" : ""}`}>
              {item.card}
              {item.count > 1 ? (
                <span className="card-count" title={`${item.count} adet`}>
                  ×{item.count}
                </span>
              ) : null}
              {selecting ? (
                item.value !== null ? (
                  <button
                    type="button"
                    className="card-pick"
                    aria-pressed={on}
                    aria-label="Kartı seç"
                    disabled={pending !== null}
                    onClick={() => setSelected(on ? chosen.filter((id) => id !== item.id) : [...chosen, item.id])}
                  >
                    {on ? "✓" : ""}
                  </button>
                ) : null
              ) : (
                item.action
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
