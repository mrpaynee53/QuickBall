"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/post-json";
import { PackArt } from "@/components/packs/PackArt";
import "./new-year.css";

export function NewYearGift({ now, start, end, claimed }: {
  now: number; start: number; end: number; claimed: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => router.refresh(), (now < start ? start : end) - now + 500);
    return () => clearTimeout(timer);
  }, [now, start, end, router]);

  if (now < start) return null;
  const received = done || claimed;
  async function collect() {
    setBusy(true);
    setError("");
    const res = await postJson<{ added: number }>("/api/new-year", {});
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setDone(true);
    router.refresh();
  }

  return (
    <section className={received ? "ny-gift ny-received" : "ny-gift"} aria-label="2027 yılbaşı hediyesi">
      <div className="ny-packs" aria-hidden="true">
        <PackArt pack="GOLD" /><PackArt pack="ICONS" /><PackArt pack="SPECIAL" />
      </div>
      <div aria-live="polite">
        <strong>{received ? "Yılbaşı hediyeni aldın!" : "Mutlu yıllar, 2027!"}</strong>
        <p>1 Gold Pack · 1 Special Pack · 1 Icon Pack</p>
        {error && <p role="alert">{error}</p>}
      </div>
      {received ? <Link className="btn btn-primary" href="/packs">Paketlere git →</Link> :
        <button className="btn btn-primary" type="button" disabled={busy} onClick={collect}>
          {busy ? "Ekleniyor…" : "Hediyeni al"}
        </button>}
    </section>
  );
}
