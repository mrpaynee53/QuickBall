"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { postJson } from "@/lib/post-json";

export function KitForm({ homeKit, awayKit }: { homeKit: string; awayKit: string }) {
  const [kit, setKit] = useState({ homeKit, awayKit });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    const res = await postJson<unknown>("/api/club/kit", kit);
    setBusy(false);
    setMessage(res.ok ? "Formalar kaydedildi." : res.error);
  }

  return (
    <div className="form">
      {([["homeKit", "İç saha forması"], ["awayKit", "Deplasman forması"]] as const).map(([key, label]) => (
        <label key={key} className="kit-choice">
          <span aria-hidden="true" className="kit-preview" style={{ color: kit[key] }} />
          {label}
          <input type="color" value={kit[key]} onChange={(e) => setKit({ ...kit, [key]: e.target.value })} style={{ width: 64, height: 44 }} />
        </label>
      ))}
      <Button variant="primary" disabled={busy} onClick={save}>Formaları kaydet</Button>
      {message ? <p role="status">{message}</p> : null}
    </div>
  );
}
