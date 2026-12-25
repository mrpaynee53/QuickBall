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
        <span key={`${shownCoins}`} className={`coin-badge${gain ? " is-gain" : ""}`} role="status" aria-label={`Coin bakiyesi: ${formatCoins(shownCoins)}`}>
          <Icon name="coin" size={18} />
          {formatCoins(shownCoins)}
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
