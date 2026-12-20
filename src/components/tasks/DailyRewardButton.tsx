"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { postJson } from "@/lib/post-json";

/** Takes the daily reward. The server checks that all five tasks are done and that today's reward is still free. */
export function DailyRewardButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [got, setGot] = useState(false);

  async function claim() {
    setBusy(true);
    setError(null);
    const res = await postJson<{ pack: string }>("/api/tasks/claim", {});
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      router.refresh();
      return;
    }
    setGot(true);
    router.refresh();
  }

  if (got) {
    return (
      <div className="form-success" role="status">
        1 Gold Pack kazandın! <Link href="/packs">Paketler sayfasından aç.</Link>
      </div>
    );
  }
  return (
    <div className="task-reward">
      {error ? (
        <div className="form-error" role="alert">
          {error}
        </div>
      ) : null}
      <Button variant="primary" disabled={busy} onClick={() => void claim()}>
        {busy ? "Alınıyor…" : "Ödülü al · 1 Gold Pack"}
      </Button>
    </div>
  );
}
