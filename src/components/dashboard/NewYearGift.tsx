"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/post-json";
import { PackArt } from "@/components/packs/PackArt";
import "./new-year.css";

function collect() {
  return postJson<{ added: number }>("/api/new-year", {});
}

export function NewYearGift({ userId, claimed }: { userId: string; claimed: boolean }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<ReturnType<typeof collect> | null>(null);
  const [state, setState] = useState<"waiting" | "added" | "previous" | "error" | "closed">("waiting");
  const [error, setError] = useState("");
  const seenKey = "quickball:2027:greeting:" + userId;

  useEffect(() => {
    if (state !== "waiting") return;
    if (claimed) {
      // The browser remembers only the greeting. Entitlement always comes from the server.
      try { if (localStorage.getItem(seenKey)) return; } catch { return; }
      setState("previous");
      return;
    }
    let active = true;
    pending.current ??= collect();
    pending.current.then(result => {
      if (!active) return;
      pending.current = null;
      if (!result.ok) {
        setError(result.error);
        setState("error");
        return;
      }
      setState(result.body.added > 0 ? "added" : "previous");
      router.refresh();
    });
    return () => { active = false; };
  }, [claimed, router, seenKey, state]);

  useEffect(() => {
    if (state === "waiting" || state === "closed") return;
    dialog.current?.showModal();
    if (state !== "error") {
      try { localStorage.setItem(seenKey, "1"); } catch { /* Storage is optional. */ }
    }
  }, [state, seenKey]);

  if (state === "waiting" || state === "closed") return null;
  return (
    <dialog ref={dialog} className="ny-gift" aria-labelledby="ny-title" onClose={() => setState("closed")}>
      <button type="button" className="ny-close" aria-label="Kapat" onClick={() => dialog.current?.close()}>×</button>
      <div className="ny-year">QUICKBALL · 2027</div>
      <h2 id="ny-title">Mutlu yıllar!</h2>
      <p>Yeni yılda kadron hayalindeki gibi, son dakika golleri de hep senin olsun!</p>
      <div className="ny-packs" aria-hidden="true">
        <PackArt pack="GOLD" /><PackArt pack="ICONS" /><PackArt pack="SPECIAL" />
      </div>
      {state === "error" ? (
        <>
          <p role="alert">{error}</p>
          <button className="btn btn-primary" type="button" onClick={() => {
            setState("waiting");
          }}>Tekrar dene</button>
        </>
      ) : (
        <>
          <strong>{state === "added" ? "Yılbaşı hediyen hesabına eklendi!" : "Yılbaşı hediyen daha önce hesabına eklendi."}</strong>
          <p>1 Gold Pack · 1 Special Pack · 1 Icon Pack</p>
          <Link className="btn btn-primary" href="/packs" onClick={() => dialog.current?.close()}>Paketlere git →</Link>
        </>
      )}
      <button className="ny-dismiss" type="button" onClick={() => dialog.current?.close()}>Oyuna devam et</button>
    </dialog>
  );
}
