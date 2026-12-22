"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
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

  return (
    <section className="panel" aria-label="Maç hazırlığı">
      <div className="panel-head">
        <h2>{lobby.opponentName} ile maç</h2>
      </div>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      <p role="status">
        {starting ? "Maç başlıyor…" : `Sen: ${lobby.myReady ? "hazır ✓" : "bekleniyor"} · ${lobby.opponentName}: ${lobby.theirReady ? "hazır ✓" : "bekleniyor"}`}
      </p>
      <Button variant="primary" block disabled={busy || lobby.myReady} onClick={ready}>
        {lobby.myReady ? "Rakip bekleniyor…" : "Hazırım"}
      </Button>
    </section>
  );
}
