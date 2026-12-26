"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ClubBadge } from "@/components/club/ClubBadge";
import { postJson } from "@/lib/post-json";
import { unlockSound } from "@/lib/sound";
import type { Lobby } from "@/server/modules/matches/service";

/** Waiting room: the broadcast starts for both once both pressed "ready". */
export function MatchLobby({ matchId, lobby: first }: { matchId: string; lobby: Lobby }) {
  const router = useRouter();
  const [lobby, setLobby] = useState(first);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const starting = lobby.startsIn !== null;

  useEffect(() => {
    if (starting) {
      router.refresh(); // the server now sends the broadcast, timed from the shared kickoff
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/social/matches/ready?id=${matchId}`, { cache: "no-store" });
        if (res.ok) setLobby((await res.json()) as Lobby);
      } catch {}
    }, 500);
    return () => clearInterval(timer);
  }, [starting, matchId, router]);

  async function ready() {
    unlockSound();
    setBusy(true);
    setError(null);
    const res = await postJson<Lobby>("/api/social/matches/ready", { matchId });
    setBusy(false);
    if (res.ok) setLobby(res.body);
    else setError(res.error);
  }

  const side = (club: Lobby["me"], user: string, isReady: boolean) => (
    <div className="vs-side">
      <ClubBadge logo={club.logo} size={104} />
      <h2>{club.name}</h2>
      <span>{user}</span>
      <em className={isReady ? "is-ready" : ""}>{isReady ? "Hazır ✓" : "Bekleniyor"}</em>
    </div>
  );

  return (
    <section className="panel vs-card" aria-label="Maç hazırlığı">
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      {side(lobby.me, "Sen", lobby.myReady)}
      <div className="vs-mid">
        <strong>VS</strong>
        <Button variant="primary" block disabled={busy || lobby.myReady} onClick={ready}>
          {lobby.myReady ? "Rakip bekleniyor…" : "Hazırım"}
        </Button>
        <p role="status">{starting ? "Maç başlıyor…" : lobby.theirReady ? "Rakibin hazır" : "Rakip bekleniyor"}</p>
      </div>
      {side(lobby.them, lobby.opponentName, lobby.theirReady)}
    </section>
  );
}
