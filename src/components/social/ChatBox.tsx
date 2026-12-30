"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { postJson } from "@/lib/post-json";
import type { Thread } from "@/server/modules/social/messages";
import { visibleMessages } from "./visible-messages";
import "./social.css";

/** Chat with one friend. With `invites`, match invites are shown and answered here too. */
export function ChatBox({ username, invites = false, since, until }: { username: string; invites?: boolean; since?: number; until?: number }) {
  const router = useRouter();
  const [thread, setThread] = useState<Thread | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  const [ended, setEnded] = useState(false);
  useEffect(() => {
    if (until === undefined) return;
    const remaining = until - Date.now();
    if (remaining <= 0) { setEnded(true); return; }
    const timer = setTimeout(() => setEnded(true), remaining);
    return () => clearTimeout(timer);
  }, [until]);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/social/messages?with=${encodeURIComponent(username)}`, { cache: "no-store" });
      if (res.ok) setThread((await res.json()) as Thread);
    } catch {}
  }, [username]);

  useEffect(() => {
    void load();
    if (ended) return;
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), 1500);
    return () => clearInterval(timer);
  }, [load, ended]);

  const messages = visibleMessages(thread?.messages ?? [], since, until);
  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [lastId]);

  async function post<T>(url: string, payload: unknown) {
    setBusy(true);
    setError(null);
    const res = await postJson<T>(url, payload);
    setBusy(false);
    if (!res.ok) setError(res.error);
    await load();
    return res;
  }

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!text.trim()) return;
    const res = await post("/api/social/messages", { to: username, text });
    if (res.ok) setText("");
  }

  const match = (payload: Record<string, string>) => post<{ matchId: string }>("/api/social/matches", payload);

  return (
    <section className="panel" aria-label="Sohbet">
      <div className="panel-head">
        <h2>{thread?.displayName ?? "Sohbet"}</h2>
      </div>
      {error ? <div className="form-error" role="alert">{error}</div> : null}

      {invites && thread ? (
        <div className="chat-invite">
          {thread.incomingInvite ? (
            <>
              <span>Seni maça davet etti</span>
              <Button variant="primary" className="btn-small" disabled={busy} onClick={async () => {
                const id = thread.incomingInvite!;
                const res = await match({ action: "accept", matchId: id });
                if (res.ok) router.push(`/matches/${id}`);
              }}>Kabul et</Button>
              <Button variant="secondary" className="btn-small" disabled={busy} onClick={() => void match({ action: "decline", matchId: thread.incomingInvite! })}>Reddet</Button>
            </>
          ) : thread.outgoingInvite ? (
            <>
              <span>Maç daveti gönderildi</span>
              <Button variant="secondary" className="btn-small" disabled={busy} onClick={() => void match({ action: "cancel", matchId: thread.outgoingInvite! })}>İptal</Button>
            </>
          ) : (
            <Button variant="primary" className="btn-small" disabled={busy} onClick={() => void match({ action: "invite", friendshipId: thread.friendshipId })}>Maça davet et</Button>
          )}
        </div>
      ) : null}

      <ul className="chat-list" ref={list} aria-live="polite">
        {messages.map((m) => (
          <li key={m.id} className={m.mine ? "is-mine" : ""}>
            {m.body}
            <time dateTime={m.at}>{new Date(m.at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</time>
          </li>
        ))}
        {thread && messages.length === 0 ? <li>Henüz mesaj yok.</li> : null}
      </ul>

      {ended ? <small>Maç sona erdi.</small> : <form className="chat-form" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Mesaj yaz" aria-label="Mesaj" autoComplete="off" />
        <Button variant="primary" type="submit" className="btn-small" disabled={busy}>Gönder</Button>
      </form>}
    </section>
  );
}
