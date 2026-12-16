"use client";

import { SoundToggle } from "./SoundToggle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatCoins } from "@/lib/format";

export function TopBar({ displayName, coins }: { displayName: string; coins: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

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
        <span className="coin-badge" role="status" aria-label={`Coin bakiyesi: ${formatCoins(coins)}`}>
          <Icon name="coin" size={18} />
          {formatCoins(coins)}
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
