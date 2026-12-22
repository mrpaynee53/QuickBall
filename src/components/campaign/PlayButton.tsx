"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { postJson } from "@/lib/post-json";
import { formatCountdown } from "@/server/modules/claims/claim-rules";

/** "Maç yap". The server checks unlock and wait time again; the countdown is only a display. */
export function PlayButton({ level, unlocked, remainingMs }: { level: number; unlocked: boolean; remainingMs: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(remainingMs);

  useEffect(() => {
    const end = Date.now() + remainingMs;
    setLeft(remainingMs);
    if (remainingMs <= 0) return;
    const timer = setInterval(() => setLeft(Math.max(0, end - Date.now())), 1000);
    return () => clearInterval(timer);
  }, [remainingMs]);

  async function play() {
    setBusy(true);
    setError(null);
    const res = await postJson<{ matchId: string }>("/api/campaign/play", { level });
    if (res.ok) {
      router.push(`/matches/campaign/${res.body.matchId}`);
      return;
    }
    setBusy(false);
    setError(res.error);
    router.refresh();
  }

  return (
    <>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      <Button variant="primary" block disabled={busy || !unlocked || left > 0} onClick={play}>
        {busy ? "Maç hazırlanıyor…" : !unlocked ? "Önce önceki leveli geç" : left > 0 ? `Tekrar: ${formatCountdown(left)}` : "Maç yap"}
      </Button>
    </>
  );
}
