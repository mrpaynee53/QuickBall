"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import { DRAFT_COINS, DRAFT_ROUNDS } from "@/server/modules/draft/draft-logic";

export function DraftAction({ matchId, reward, next }: { matchId: string; reward: number; next: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function claim() {
    setBusy(true);
    const res = await postJson<unknown>("/api/draft", { action: "claim", value: matchId });
    if (res.ok) return window.location.replace("/draft");
    setError(res.error);
    setBusy(false);
  }
  if (!reward) return <Link className="btn btn-primary" prefetch={false} href="/draft">{next ? next + ". maça geç ›" : "Quick Draft’a dön"}</Link>;
  return <div>
    <Button variant="primary" disabled={busy} onClick={() => void claim()}>
      {busy ? "Alınıyor…" : "Ödülü al · " + formatCoins(reward) + " coin" + (reward === DRAFT_COINS[DRAFT_ROUNDS] ? " + Gold Pack" : "")}
    </Button>
    {error && <p role="alert">{error} <Link href="/draft">Draft’a dön</Link></p>}
  </div>;
}
