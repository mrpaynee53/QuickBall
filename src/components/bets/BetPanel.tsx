"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";
import "./bets.css";
import type { BetList } from "@/server/modules/bets/service";

const QUICK = [1000, 5000, 25000, 50000];
const SIGN = { home: "1", draw: "X", away: "2" } as const;
const odds = (n: number) => (n / 100).toFixed(2);

/** 1-X-2 bets. With `matchId`, only that match (the lobby); otherwise all open matches and the latest bets. */
export function BetPanel({ matchId, initialData = null }: { matchId?: string; initialData?: BetList | null }) {
  const router = useRouter();
  const [data, setData] = useState<BetList | null>(initialData);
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
  const mine = matchId ? [] : (data?.mine.slice(0, 6) ?? []) // newest six; older ones drop off;
  if (open.length === 0 && mine.length === 0) return null;
  const name = (pick: string, home: string, away: string) => (pick === "home" ? home : pick === "away" ? away : "Beraberlik");

  return (
    <section className="panel is-key" aria-label="Bahis">
      <div className="panel-head">
        <h2>Bahis</h2>
        {matchId ? null : <Link href="/matches" className="dash-head-link">Maçlara git</Link>}
      </div>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      {open.some((m) => m.picks.length > 0) ? (
        <div className="bet-stake" role="group" aria-label="Bahis miktarı">
          {QUICK.map((n) => (
            <button key={n} type="button" aria-pressed={stake === n} onClick={() => setStake(n)}>{n / 1000}K</button>
          ))}
          <input type="number" inputMode="numeric" min={100} max={50000} value={stake} aria-label="Başka miktar (en fazla 50.000)" onChange={(e) => setStake(Number(e.target.value))} />
        </div>
      ) : null}
      {open.map((m) => (
        <div key={m.matchId} className="bet-match">
          <p><strong>{m.home} - {m.away}</strong></p>
          <div className="bet-odds">
            {(["home", "draw", "away"] as const).map((p) => (
              <button
                key={p}
                type="button"
                className={m.myBet?.pick === p ? "is-picked" : ""}
                disabled={busy || !m.picks.includes(p)}
                aria-label={`${name(p, m.home, m.away)}, oran ${odds(m.odds[p])}`}
                onClick={() => void bet(m.matchId, p)}
              >
                <span>{SIGN[p]}</span>
                <strong>{odds(m.odds[p])}</strong>
              </button>
            ))}
          </div>
          {m.myBet ? (
            <p>Bahsin: {name(m.myBet.pick, m.home, m.away)}, {formatCoins(m.myBet.stake)} coin. Kazanırsan {formatCoins(Math.floor((m.myBet.stake * m.myBet.odds) / 100))} alırsın.</p>
          ) : m.picks.length > 0 ? (
            <p>Orana dokununca {formatCoins(stake)} coin yatar.</p>
          ) : null}
        </div>
      ))}
      {mine.length > 0 ? (
        <ul className="bet-list">
          {mine.map((b) => (
            <li key={b.id}>
              <span>{b.title}: {SIGN[b.pick as keyof typeof SIGN]} · {formatCoins(b.stake)}</span>
              <span className={`bet-result${b.payout === null ? "" : b.payout > 0 ? " is-won" : " is-lost"}`}>
                {b.payout === null ? "bekliyor" : b.payout > 0 ? `+${formatCoins(b.payout)}` : "kaybetti"}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
