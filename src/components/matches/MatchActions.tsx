"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { usePulse } from "@/components/social/pulse-store";
import { postJson } from "@/lib/post-json";
import type { Thread } from "@/server/modules/social/messages";

function usePoll<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok) setData((await res.json()) as T);
      } catch {}
    };
    void load();
    const timer = setInterval(load, 2000);
    return () => clearInterval(timer);
  }, [url]);
  return [data, setData] as const;
}

type Vote = { mine: boolean; theirs: boolean; done: boolean };

/** "Show result" of a live friend match: both players have to ask. */
export function SkipVote({ matchId, onSkip }: { matchId: string; onSkip: () => void }) {
  const [vote, setVote] = usePoll<Vote>(`/api/social/matches/skip?id=${matchId}`);
  useEffect(() => {
    if (vote?.done) onSkip();
  }, [vote?.done, onSkip]);

  async function ask() {
    const res = await postJson<Vote>("/api/social/matches/skip", { matchId });
    if (res.ok) setVote(res.body);
  }

  return (
    <div>
      <Button variant="secondary" className="btn-small" disabled={vote?.mine} onClick={ask}>
        {vote?.mine ? "Rakibin onayı bekleniyor…" : vote?.theirs ? "Rakip sonucu görmek istiyor · Kabul et" : "Sonucu gör (iki oyuncu onaylamalı)"}
      </Button>
    </div>
  );
}

/** A rematch is an ordinary match invite to the same friend. */
export function Rematch({ opponent }: { opponent: string }) {
  const router = useRouter();
  const [thread] = usePoll<Thread>(`/api/social/messages?with=${encodeURIComponent(opponent)}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Only the tab that sent this particular invitation follows its acceptance.
  const [sentId, setSentId] = useState<string | null>(null);
  const { live } = usePulse();
  useEffect(() => {
    if (sentId && live === `/matches/${sentId}`) {
      setSentId(null);
      router.push(live);
    }
  }, [sentId, live, router]);
  if (!thread) return null;
  const incoming = thread.incomingInvite;

  async function go() {
    setBusy(true);
    setError(null);
    const res = await postJson<{ matchId: string }>(
      "/api/social/matches",
      incoming ? { action: "accept", matchId: incoming } : { action: "invite", friendshipId: thread!.friendshipId },
    );
    setBusy(false);
    if (!res.ok) setError(res.error);
    else if (incoming) router.push(`/matches/${incoming}`);
    else setSentId(res.body.matchId);
  }

  return (
    <>
      <Button variant="primary" block disabled={busy || (!incoming && thread.outgoingInvite !== null)} onClick={go}>
        {incoming ? "Rövanşı kabul et" : thread.outgoingInvite ? "Rövanş daveti gönderildi" : "Rövanş"}
      </Button>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
    </>
  );
}
