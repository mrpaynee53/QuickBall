"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import type { BetList } from "@/server/modules/bets/service";

const odds = (n: number) => (n / 100).toFixed(2);

/** 1-X-2 bets. With `matchId`, only that match (the lobby); otherwise all open matches and the latest bets. */
export function BetPanel({ matchId }: { matchId?: string }) {
  const router = useRouter();
  const [data, setData] = useState<BetList | null>(null);
  const [stake, setStake] = useState(1000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/bets", { cache: "no-store" });
      if (res.ok) setData((await res.json()) as BetList);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), 3000);
    return () => clearInterval(timer);
  }, [load]);

  async function bet(id: string, pick: string) {
    setBusy(true);
    setError(null);
    const res = await postJson<unknown>("/api/bets", { matchId: id, pick, stake });
    setBusy(false);
    if (!res.ok) setError(res.error);
    await load();
    router.refresh();
  }

  const open = data?.open.filter((m) => !matchId || m.matchId === matchId) ?? [];
  const mine = matchId ? [] : (data?.mine ?? []);
  if (open.length === 0 && mine.length === 0) return null;
  const name = (pick: string, home: string, away: string) => (pick === "home" ? home : pick === "away" ? away : "Beraberlik");

  return (
    <section className="panel" aria-label="Bahis">
      <div className="panel-head">
        <h2>Bahis</h2>
      </div>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      {open.some((m) => m.picks.length > 0) ? (
        <div className="field">
          <label htmlFor="stake">Miktar (en fazla 50.000)</label>
          <input id="stake" type="number" inputMode="numeric" min={100} max={50000} value={stake} onChange={(e) => setStake(Number(e.target.value))} />
        </div>
      ) : null}
      {open.map((m) => (
        <div key={m.matchId}>
          <p><strong>{m.home} - {m.away}</strong></p>
          <p>1: {odds(m.odds.home)} · X: {odds(m.odds.draw)} · 2: {odds(m.odds.away)}</p>
          {m.myBet ? (
            <p>Bahsin: {name(m.myBet.pick, m.home, m.away)} · {formatCoins(m.myBet.stake)} coin ({odds(m.myBet.odds)})</p>
          ) : (
            m.picks.map((p) => (
              <Button key={p} variant="secondary" className="btn-small" disabled={busy} onClick={() => void bet(m.matchId, p)}>
                {name(p, m.home, m.away)} · {odds(m.odds[p])}
              </Button>
            ))
          )}
        </div>
      ))}
      {mine.length > 0 ? (
        <ul>
          {mine.map((b) => (
            <li key={b.id}>
              {b.title}: {b.pick === "home" ? "1" : b.pick === "away" ? "2" : "X"} · {formatCoins(b.stake)} → {b.payout === null ? "bekliyor" : b.payout > 0 ? `+${formatCoins(b.payout)}` : "kaybetti"}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
