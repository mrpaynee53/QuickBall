"use client";

import { playSound, unlockSound } from "@/lib/sound";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlayerCard } from "@/components/cards/PlayerCard";
import type { QuickballCardData } from "@/components/cards/card-types";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { PackArt } from "./PackArt";
import { PackReveal } from "./PackReveal";
import "../social/social.css";

export type PackInfo = { id: string; name: string; price: number; description: string };
export type PendingInfo = { id: string; pack: string; packName: string; sellValue: number | null; card: QuickballCardData };
export type OwnedPackInfo = { id: string; name: string; from: string };

const ACCENT: Record<string, string> = { GOLD: "pack-card", SPECIAL: "pack-card pack-card-special", ICONS: "pack-card pack-card-icons" };

/** Buying (with a confirm step), opening won packs, and the Keep / Sell choice. It only shows and sends; the server decides everything. */
export function PackArea({ packs, balance, pending, owned = [], opened = null }: { opened?: string | null; packs: PackInfo[]; balance: number; pending: PendingInfo | null; owned?: OwnedPackInfo[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  // Only a pack opened just now is animated; a waiting card is not replayed on a later visit.
  const [fresh, setFresh] = useState<string | null>(opened);

  async function buy(pack: PackInfo) {
    unlockSound();
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await postJson<{ openingId: string }>("/api/packs/buy", { pack: pack.id, key: crypto.randomUUID() });
    setBusy(false);
    setConfirming(null);
    if (!res.ok) {
      playSound("error");
      setError(res.error);
      router.refresh();
      return;
    }
    setFresh(res.body.openingId);
    router.refresh();
  }

  async function openOwned(packId: string) {
    unlockSound();
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await postJson<{ openingId: string }>("/api/packs/open-owned", { packId });
    setBusy(false);
    if (!res.ok) {
      playSound("error");
      setError(res.error);
      router.refresh();
      return;
    }
    setFresh(res.body.openingId);
    router.refresh();
  }

  async function resolve(action: "keep" | "sell") {
    if (!pending) return;
    setBusy(true);
    setError(null);
    const res = await postJson<{ status: string; payout: number }>("/api/packs/resolve", { openingId: pending.id, action });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      router.refresh();
      return;
    }
    playSound(res.body.status === "KEPT" ? "place" : "coin");
    setNotice(res.body.status === "KEPT" ? "Kart koleksiyonuna eklendi." : `Kart satıldı: +${formatCoins(res.body.payout)} coin.`);
    router.refresh();
  }

  return (
    <>
      {notice ? (
        <div className="form-success" role="status">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div className="form-error" role="alert">
          {error}
        </div>
      ) : null}

      {pending && pending.id === fresh ? <PackReveal key={pending.id} pack={pending.pack} card={pending.card} onDone={() => setFresh(null)} /> : null}

      {pending ? (
        <section className="panel pack-result">
          <h2>{pending.packName} açıldı</h2>
          <div className="pack-reveal">
            <div className="card-slot">
              <PlayerCard card={pending.card} />
            </div>
          </div>
          <p>Kartı koleksiyonunda tutabilir ya da satabilirsin.</p>
          <div className="pack-result-actions">
            <Button variant="primary" disabled={busy} onClick={() => resolve("keep")}>
              Tut
            </Button>
            <Button variant="secondary" disabled={busy || pending.sellValue === null} onClick={() => resolve("sell")}>
              {pending.sellValue === null ? "Satılamaz" : `Sat (+${formatCoins(pending.sellValue)})`}
            </Button>
          </div>
        </section>
      ) : (
        <>
          {owned.length > 0 ? (
            <section className="panel" aria-label="Açılmamış paketler">
              <div className="panel-head">
                <h2>Açılmamış paketlerin</h2>
                <span className="badge">{owned.length}</span>
              </div>
              <ul className="social-list">
                {owned.map((p) => (
                  <li key={p.id} className="social-row">
                    <span className="social-who">
                      <strong>{p.name}</strong>
                      <small>{p.from}</small>
                    </span>
                    <Button variant="primary" className="btn-small" disabled={busy} onClick={() => void openOwned(p.id)}>
                      {busy ? "Açılıyor…" : "Aç"}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <div className="pack-grid">
            {packs.map((pack) => {
              const canAfford = balance >= pack.price;
              const isConfirming = confirming === pack.id;
              return (
                <section key={pack.id} className={ACCENT[pack.id] ?? "pack-card"}>
                  <div className="pack-art">
                    <PackArt pack={pack.id} className="pack-image" />
                  </div>
                  <h2>{pack.name}</h2>
                  <p>{pack.description}</p>
                  <span className="pack-price">
                    <Icon name="coin" size={20} />
                    {formatCoins(pack.price)}
                  </span>
                  {!canAfford ? <span className="pack-note">Yeterli coinin yok.</span> : null}
                  {isConfirming ? (
                    <div className="pack-actions">
                      <Button variant="primary" disabled={busy} onClick={() => buy(pack)}>
                        {busy ? "Açılıyor…" : "Onayla"}
                      </Button>
                      <Button variant="secondary" disabled={busy} onClick={() => setConfirming(null)}>
                        Vazgeç
                      </Button>
                    </div>
                  ) : (
                    <Button variant="primary" disabled={busy || !canAfford} onClick={() => setConfirming(pack.id)}>
                      Satın al ve aç
                    </Button>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
