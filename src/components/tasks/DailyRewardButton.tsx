"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PackArt } from "@/components/packs/PackArt";
import { postJson } from "@/lib/post-json";
import { playSound, unlockSound } from "@/lib/sound";
import "@/components/claims/claim-reveal.css";

/** The corner of a task panel: progress count, then the reward button, then "Alındı". The server checks everything. */
export function TaskReward({ done, total, claimed, url, pack }: { done: number; total: number; claimed: boolean; url: string; pack: "Gold Pack" | "Special Pack" }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [packId, setPackId] = useState<string | null>(null);

  useEffect(() => {
    if (packId && !dialog.current?.open) dialog.current?.showModal();
  }, [packId]);

  async function claim() {
    unlockSound();
    setBusy(true);
    setError(null);
    const res = await postJson<{ packId: string }>(url, {});
    setBusy(false);
    if (!res.ok) setError(res.error);
    else {
      playSound("fanfare");
      setPackId(res.body.packId);
    }
    router.refresh();
  }

  async function open() {
    setBusy(true);
    setError(null);
    const res = await postJson<{ openingId: string }>("/api/packs/open-owned", { packId });
    if (res.ok) return router.push(`/packs?ac=${encodeURIComponent(res.body.openingId)}`);
    setBusy(false);
    setError(res.error);
  }

  return (
    <>
      {done === total && !claimed ? (
        <Button variant="primary" className="btn-small" disabled={busy} onClick={() => void claim()}>
          Ödülü al
        </Button>
      ) : (
        <span className="badge">{claimed ? "Alındı ✓" : `${done}/${total}`}</span>
      )}
      {error && !packId ? <span className="inline-error" role="alert">{error}</span> : null}
      {packId ? (
        <dialog ref={dialog} className="claim-reveal task-prize" aria-label={`${pack} kazandın`} onClose={() => setPackId(null)}>
          <div className="cr-body">
            <div className="cr-item">
              <section className={pack === "Special Pack" ? "pack-card pack-card-special" : "pack-card"}>
                <div className="pack-art">
                  <PackArt pack={pack === "Special Pack" ? "SPECIAL" : "GOLD"} className="pack-image" />
                </div>
                <h2>{pack}</h2><p>Paketi kazandın!</p>
              </section>
            </div>
            {error ? <div className="form-error" role="alert">{error}</div> : null}
            <div className="cr-foot">
              <Button variant="primary" disabled={busy} onClick={() => void open()}>Aç</Button>
              <Button variant="secondary" disabled={busy} onClick={() => dialog.current?.close()}>Tut</Button>
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
