"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FEEDBACK_MAX } from "@/lib/feedback";
import { postJson } from "@/lib/post-json";

export function FeedbackForm() {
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
        <label htmlFor="message">Fikrin ya da gördüğün hata</label>
        <textarea id="message" rows={6} maxLength={FEEDBACK_MAX} value={text} onChange={(e) => setText(e.target.value)} />
        <p className="field-hint">{text.length}/{FEEDBACK_MAX}</p>
      </div>
      <Button variant="primary" type="submit" disabled={busy || text.trim().length < 5}>{busy ? "Gönderiliyor…" : "Gönder"}</Button>
    </form>
  );
}
