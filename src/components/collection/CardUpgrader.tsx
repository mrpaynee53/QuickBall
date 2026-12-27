"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { playSound, unlockSound } from "@/lib/sound";

type Option = { add: number; price: number; ovr: number; from: number; to: number; changes: string; estimated: boolean };
type Copy = { id: string; ovr: number; upgrade: number; inSquad: boolean; options: Option[] };

/** Lets the player buy up to +3 for one copy. It only shows and asks; the server decides and charges. */
export function CardUpgrader({ cardId, onDone }: { cardId: string; onDone?: () => void }) {
  const router = useRouter();
  const [copies, setCopies] = useState<Copy[] | null>(null);
  const [picked, setPicked] = useState<(Option & { id: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/collection/upgrade?${new URLSearchParams({ cardId })}`).catch(() => null);
    if (res?.ok) setCopies(((await res.json()) as { copies: Copy[] }).copies);
    else setError("Kart bilgisi yüklenemedi.");
  }

  async function confirm() {
    if (!picked) return;
    unlockSound();
    setBusy(true);
    setError(null);
    const res = await postJson<{ balance: number }>("/api/collection/upgrade", { userCardId: picked.id, add: picked.add });
    setBusy(false);
    setPicked(null);
    playSound(res.ok ? "coin" : "error");
    if (!res.ok) setError(res.error);
    await load();
    router.refresh();
    if (res.ok) onDone?.();
  }

  return (
    <div className="position-trainer">
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      {!copies ? (
        <Button variant="secondary" onClick={() => void load()}>
          Kartı yükselt
        </Button>
      ) : picked ? (
        <div className="position-confirm">
          <p>Güç {picked.from} → {picked.to}{picked.estimated ? " (tahmini)" : ""}</p>
          <p>{picked.changes}</p>
          <p>Bu kopya {picked.ovr} OVR olsun mu? Ücret: {formatCoins(picked.price)} coin. Geri alınamaz.</p>
          <div className="position-options">
            <Button variant="primary" className="btn-small" disabled={busy} onClick={() => void confirm()}>
              {busy ? "…" : "Evet, yükselt"}
            </Button>
            <Button variant="secondary" className="btn-small" disabled={busy} onClick={() => setPicked(null)}>
              Vazgeç
            </Button>
          </div>
        </div>
      ) : (
        copies.map((c, i) => (
          <div key={c.id} className="position-confirm">
            <p>
              {i + 1}. kopya · {c.ovr} OVR{c.upgrade ? ` (+${c.upgrade})` : ""}{c.inSquad ? " · kadroda" : ""}
            </p>
            <div className="position-options">
              {c.options.length === 0 ? <span className="position-note">Daha fazla yükseltilemez.</span> : null}
              {c.options.map((o) => (
                <Button key={o.add} variant="primary" className="btn-small" onClick={() => setPicked({ id: c.id, ...o })}>
                  +{o.add} OVR · +{o.to - o.from} güç · {formatCoins(o.price)}
                </Button>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
