"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { postJson } from "@/lib/post-json";

export function FeedbackForm() {
  const id = useId(); // the form can be on the page twice (side tab and /feedback)
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await postJson<unknown>("/api/feedback", { message: text });
    setBusy(false);
    if (!res.ok) return setMessage({ ok: false, text: res.error });
    setText("");
    setMessage({ ok: true, text: "Teşekkürler, mesajın bize ulaştı." });
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {message ? <div className={message.ok ? "form-success" : "form-error"} role="status">{message.text}</div> : null}
      <div className="field">
        <label htmlFor={id}>Fikrin ya da gördüğün hata</label>
        <textarea id={id} rows={6} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <Button variant="primary" type="submit" disabled={busy || text.trim().length < 5}>{busy ? "Gönderiliyor…" : "Gönder"}</Button>
    </form>
  );
}
