"use client";

import { SoundToggle } from "./SoundToggle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useHeldCoins, usePulse } from "@/components/social/pulse-store";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatCoins } from "@/lib/format";

export function TopBar({ displayName, coins }: { displayName: string; coins: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  // The newest of the two sources wins: the server render, or the poll that runs on every page.
  const [balance, setBalance] = useState(coins);
  const polled = usePulse().coins;
  useEffect(() => setBalance(coins), [coins]);
  useEffect(() => { if (polled !== undefined) setBalance(polled); }, [polled]);
  const shownCoins = Math.max(0, balance - useHeldCoins());
  const before = useRef(shownCoins);
  const [gain, setGain] = useState(0);
  useEffect(() => {
    const diff = shownCoins - before.current;
    before.current = shownCoins;
    if (diff > 0) setGain(diff);
  }, [shownCoins]);

  const badge = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let frame = 0;
    let timeout = 0;
    const flights: Animation[] = [];
    function receive(event: Event) {
      const { amount, balance, x, y } = (event as CustomEvent<{ amount: number; balance: number; x: number; y: number }>).detail;
      const target = badge.current;
      if (!target) return;
      before.current = balance;
      setBalance(balance);
      setGain(0);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !target.animate) return;
      const box = target.getBoundingClientRect();
      const dx = x - box.left - 18;
      const dy = y - box.top - box.height / 2;
      const start = performance.now();
      function tick(now: number) {
        const t = Math.max(0, Math.min(1, (now - start - 410) / 665));
        setCount(balance - Math.round(amount * (1 - t) ** 2));
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      setCount(balance - amount);
      frame = requestAnimationFrame(tick);
      timeout = window.setTimeout(() => setCount(null), 1450);
      target.querySelectorAll<HTMLElement>(".qb-flying").forEach((coin, i) => {
        const spread = (i % 2 ? -1 : 1) * (24 + i * 5);
        flights.push(coin.animate([
          { transform: `translate(${dx}px,${dy}px) scale(.6)`, opacity: 0 },
          { transform: `translate(${dx * .94 + spread}px,${dy * .76}px) scale(1.15)`, opacity: 1, offset: .24 },
          { transform: "translate(0,0) scale(.8)", opacity: 1, offset: .94 },
          { transform: "scale(.35)", opacity: 0 }
        ], { duration: 560, delay: i * 78, easing: "cubic-bezier(.32,.05,.69,1)" }));
      });
    }
    window.addEventListener("qb:draft-paid", receive);
    return () => {
      window.removeEventListener("qb:draft-paid", receive);
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      flights.forEach(a => a.cancel());
    };
  }, []);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <header className="topbar">
      <span className="wordmark topbar-brand">QUICKBALL</span>
      <div className="topbar-right">
        <span ref={badge} className={`coin-badge${count !== null ? " qb-counting" : ""}${gain ? " is-gain" : ""}`} role="status" aria-label={`Coin bakiyesi: ${formatCoins(shownCoins)}`}>
          <Icon name="coin" size={18} />
          {formatCoins(count ?? shownCoins)}
          {Array.from({length: 7}, (_, i) => <i className="qb-flying" key={i} aria-hidden="true"><Icon name="coin" size={19} /></i>)}
          {gain ? <em className="coin-gain" onAnimationEnd={() => setGain(0)}>+{formatCoins(gain)}</em> : null}
        </span>
        <SoundToggle />
        <Link href="/profile" className="profile-chip" aria-label="Profilim">
          <span className="avatar" aria-hidden="true">
            {displayName.charAt(0).toUpperCase()}
          </span>
          <span className="name">{displayName}</span>
        </Link>
        <Button variant="icon" onClick={logout} disabled={busy} aria-label="Çıkış yap" title="Çıkış yap">
          <Icon name="logout" size={20} />
        </Button>
      </div>
    </header>
  );
}
