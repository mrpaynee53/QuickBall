"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { playSound, unlockSound } from "@/lib/sound";
import { postJson } from "@/lib/post-json";
import { DRAFT_COINS, DRAFT_ROUNDS } from "@/server/modules/draft/draft-logic";

export function DraftAction({ matchId, reward, next }: { matchId: string; reward: number; next: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(0);
  const origin = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!paid) return;
    const timer = setTimeout(() => window.location.replace("/draft"), 1650);
    return () => clearTimeout(timer);
  }, [paid]);
  async function claim() {
    unlockSound();
    setBusy(true);
    const res = await postJson<{ amount?: number; balance?: number }>("/api/draft", { action: "claim", value: matchId });
    if (res.ok) {
      const { amount, balance } = res.body;
      const box = origin.current?.getBoundingClientRect();
      if (!amount || balance === undefined || !box) return window.location.replace("/draft");
      setPaid(amount);
      playSound("coin");
      window.dispatchEvent(new CustomEvent("qb:draft-paid", {
        detail: { amount, balance, x: box.left + box.width / 2, y: box.top + box.height / 2 }
      }));
      return;
    }
    setError(res.error);
    setBusy(false);
  }
  if (!reward) return <Link className="btn btn-primary" prefetch={false} href="/draft">{next ? next + ". maça geç ›" : "Quick Draft’a dön"}</Link>;
  if (paid) return <div role="status" className="draft-paid">
    <b>+{formatCoins(paid)} coin</b>
    <span>{paid === DRAFT_COINS[DRAFT_ROUNDS] ? "Gold Pack de eklendi" : "Bakiyene eklendi"}</span>
  </div>;
  return <div ref={origin}>
    <Button variant="primary" disabled={busy} onClick={() => void claim()}>
      {busy ? "Alınıyor…" : "Ödülü al · " + formatCoins(reward) + " coin" + (reward === DRAFT_COINS[DRAFT_ROUNDS] ? " + Gold Pack" : "")}
    </Button>
    {error && <p role="alert">{error} <Link href="/draft">Draft’a dön</Link></p>}
  </div>;
}
