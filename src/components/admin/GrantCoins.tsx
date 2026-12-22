"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { formatCoins } from "@/lib/format";
import { postJson } from "@/lib/post-json";

export function GrantCoins() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const username = String(data.get("username") ?? "").trim();
    const amount = Number(data.get("amount"));
    if (!window.confirm(`${username} kullanıcısına ${formatCoins(amount)} coin verilsin mi?`)) return;
    setBusy(true);
    setMessage(null);
    const res = await postJson<{ username: string; amount: number; balance: number }>("/api/admin/coins", { username, amount });
    setBusy(false);
    if (!res.ok) return setMessage({ ok: false, text: res.error });
    setMessage({ ok: true, text: `@${res.body.username}: +${formatCoins(res.body.amount)} coin. Yeni bakiye: ${formatCoins(res.body.balance)}` });
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {message ? <div className={message.ok ? "form-success" : "form-error"} role="status">{message.text}</div> : null}
      <Field id="username" label="Kullanıcı adı" autoCapitalize="none" autoComplete="off" spellCheck={false} required />
      <Field id="amount" label="Coin miktarı" type="number" inputMode="numeric" min={1} max={10000000} defaultValue={100000} required />
      <Button variant="primary" type="submit" disabled={busy}>{busy ? "Gönderiliyor…" : "Coin ver"}</Button>
    </form>
  );
}
