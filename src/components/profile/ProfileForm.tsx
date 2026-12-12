"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

export function ProfileForm({ initialDisplayName }: { initialDisplayName: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setBusy(true);
    const data = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: String(data.get("displayName") ?? "") }),
      });
      if (res.ok) {
        setSaved(true);
        router.refresh();
        return;
      }
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Kaydedilemedi. Lütfen tekrar dene.");
    } catch {
      setError("Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {error ? (
        <div className="form-error" role="alert">
          {error}
        </div>
      ) : null}
      {saved ? (
        <div className="form-success" role="status">
          Görünen ad kaydedildi.
        </div>
      ) : null}
      <Field id="displayName" label="Görünen ad" defaultValue={initialDisplayName} hint="2-24 karakter." required />
      <Button variant="primary" type="submit" disabled={busy}>
        {busy ? "Kaydediliyor…" : "Kaydet"}
      </Button>
    </form>
  );
}
