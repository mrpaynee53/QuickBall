"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { postJson } from "@/lib/post-json";
import { unlockSound } from "@/lib/sound";
import type { FriendRow, SearchHit } from "@/server/modules/social/friends-service";
import type { InviteRow, ReadyRow } from "@/server/modules/matches/service";
import { usePulse } from "./pulse-store";
import "./social.css";

type Props = {
  username: string;
  friends: FriendRow[];
  incoming: FriendRow[];
  outgoing: FriendRow[];
  matchIncoming: InviteRow[];
  matchOutgoing: InviteRow[];
  matchReady: ReadyRow[];
  /** TEMPORARY: shows the test bot panel (owner only). */
  canPlayBot?: boolean;
};

function Who({ displayName, username, clubName }: { displayName: string; username: string; clubName: string | null }) {
  return (
    <span className="social-who">
      <strong>{displayName}</strong>
      <small>
        @{username}
        {clubName ? ` · ${clubName}` : ""}
      </small>
    </span>
  );
}

/** Search, friend requests, friends and match invites. It only shows and sends: the server decides everything. */
export function SocialBoard({ username, friends, incoming, outgoing, matchIncoming, matchOutgoing, matchReady, canPlayBot = false }: Props) {
  const router = useRouter();
  const { unread, bySender } = usePulse();
  // A new message or invite arrived: reload the lists.
  useEffect(() => router.refresh(), [unread, router]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  // While one of my invites is waiting for an answer, check again every few seconds (only while the tab is visible).
  useEffect(() => {
    if (matchOutgoing.length === 0) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 4000);
    return () => clearInterval(timer);
  }, [matchOutgoing.length, router]);

  async function act<T>(key: string, url: string, payload: unknown, okNotice?: string, onOk?: (body: T) => void) {
    unlockSound(); // a click: lets the match broadcast play sounds on the next page
    setBusy(key);
    setError(null);
    setNotice(null);
    const res = await postJson<T>(url, payload);
    setBusy(null);
    setConfirmRemove(null);
    if (!res.ok) {
      setError(res.error);
      router.refresh();
      return;
    }
    if (okNotice) setNotice(okNotice);
    onOk?.(res.body);
    router.refresh();
  }

  const friendAction = (key: string, payload: Record<string, string>, okNotice?: string, onOk?: () => void) =>
    act<{ done: true }>(key, "/api/social/friends", payload, okNotice, onOk);
  const matchAction = <T,>(key: string, payload: Record<string, string>, okNotice?: string, onOk?: (b: T) => void) =>
    act<T>(key, "/api/social/matches", payload, okNotice, onOk);

  async function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSearching(true);
    const q = String(new FormData(e.currentTarget).get("q") ?? "");
    try {
      const res = await fetch(`/api/social/search?${new URLSearchParams({ q })}`);
      const body = (await res.json().catch(() => null)) as { items?: SearchHit[]; error?: string } | null;
      if (!res.ok || !body?.items) {
        setHits(null);
        setError(body?.error ?? "Arama yapılamadı. Lütfen tekrar dene.");
      } else {
        setHits(body.items);
      }
    } catch {
      setError("Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.");
    } finally {
      setSearching(false);
    }
  }

  function sendRequest(hit: SearchHit) {
    void friendAction(`req:${hit.username}`, { action: "request", username: hit.username }, `${hit.displayName} kişisine istek gönderildi.`, () =>
      setHits((list) => list?.map((h) => (h.username === hit.username ? { ...h, relation: "sent" } : h)) ?? null),
    );
  }

  const disabled = busy !== null;

  return (
    <>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      {notice ? <div className="form-success" role="status">{notice}</div> : null}

      {matchReady.length > 0 ? (
        <section className="panel" aria-label="Hazır maçlar">
          <div className="panel-head">
            <h2>Maç hazır</h2>
          </div>
          <ul className="social-list">
            {matchReady.map((m) => (
              <li key={m.matchId} className="social-row">
                <span className="social-who">
                  <strong>{m.displayName}</strong>
                  <small>Davetini kabul etti</small>
                </span>
                <Link className="btn btn-primary btn-small" href={`/matches/${m.matchId}`}>
                  Maçı izle
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {canPlayBot ? (
        <section className="panel" aria-label="Test botu">
          <div className="panel-head">
            <h2>Test botu</h2>
            <span className="badge">Geçici</span>
          </div>
          <p className="social-empty">Arkadaş beklemeden hemen maç oyna. Takım sayfasında 11 oyuncunun dolu olması gerekir.</p>
          <div className="social-actions" style={{ marginTop: "var(--space-3)" }}>
            {(
              [
                ["easy", "Zayıf bot"],
                ["medium", "Orta bot"],
                ["hard", "Güçlü bot"],
              ] as const
            ).map(([level, label]) => (
              <Button
                key={level}
                variant="primary"
                className="btn-small"
                disabled={disabled}
                onClick={() =>
                  void matchAction<{ matchId: string }>(`bot:${level}`, { action: "bot", level }, undefined, (b) => router.push(`/matches/${b.matchId}`))
                }
              >
                {busy === `bot:${level}` ? "Oynanıyor…" : label}
              </Button>
            ))}
          </div>
        </section>
      ) : null}

      {matchIncoming.length > 0 ? (
        <section className="panel" aria-label="Gelen maç davetleri">
          <div className="panel-head">
            <h2>Maç davetleri</h2>
            <span className="badge">{matchIncoming.length}</span>
          </div>
          <ul className="social-list">
            {matchIncoming.map((m) => (
              <li key={m.matchId} className="social-row">
                <span className="social-who">
                  <strong>{m.displayName}</strong>
                  <small>@{m.username} seni maça davet etti · {m.minutesLeft} dk kaldı</small>
                </span>
                <span className="social-actions">
                  <Button
                    variant="primary"
                    className="btn-small"
                    disabled={disabled}
                    onClick={() =>
                      void matchAction<{ matchId: string }>(`ma:${m.matchId}`, { action: "accept", matchId: m.matchId }, undefined, (b) => router.push(`/matches/${b.matchId}`))
                    }
                  >
                    {busy === `ma:${m.matchId}` ? "Açılıyor…" : "Kabul et"}
                  </Button>
                  <Button variant="secondary" className="btn-small" disabled={disabled} onClick={() => void matchAction(`md:${m.matchId}`, { action: "decline", matchId: m.matchId }, "Davet reddedildi.")}>
                    Reddet
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="panel" aria-label="Oyuncu ara">
        <div className="panel-head">
          <h2>Arkadaş ekle</h2>
        </div>
        <InviteFriend username={username} />
        <form className="social-search" onSubmit={onSearch} noValidate>
          <Field id="q" label="Kullanıcı adı" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={20} hint="En az 3 karakter." />
          <Button variant="primary" type="submit" disabled={searching}>
            {searching ? "Aranıyor…" : "Ara"}
          </Button>
        </form>
        {hits ? (
          hits.length === 0 ? (
            <p className="social-empty">Bu kullanıcı adıyla başlayan oyuncu bulunamadı.</p>
          ) : (
            <ul className="social-list">
              {hits.map((h) => (
                <li key={h.username} className="social-row">
                  <Who {...h} />
                  {h.relation === "none" ? (
                    <Button variant="primary" className="btn-small" disabled={disabled} onClick={() => sendRequest(h)}>
                      İstek gönder
                    </Button>
                  ) : (
                    <span className="social-tag">
                      {h.relation === "friend" ? "Arkadaşsınız" : h.relation === "sent" ? "İstek gönderildi" : "Sana istek gönderdi"}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )
        ) : null}
      </section>

      {incoming.length > 0 ? (
        <section className="panel" aria-label="Gelen arkadaşlık istekleri">
          <div className="panel-head">
            <h2>Arkadaşlık istekleri</h2>
            <span className="badge">{incoming.length}</span>
          </div>
          <ul className="social-list">
            {incoming.map((r) => (
              <li key={r.friendshipId} className="social-row">
                <Who {...r} />
                <span className="social-actions">
                  <Button variant="primary" className="btn-small" disabled={disabled} onClick={() => void friendAction(`fa:${r.friendshipId}`, { action: "accept", friendshipId: r.friendshipId }, `${r.displayName} artık arkadaşın.`)}>
                    Kabul et
                  </Button>
                  <Button variant="secondary" className="btn-small" disabled={disabled} onClick={() => void friendAction(`fr:${r.friendshipId}`, { action: "reject", friendshipId: r.friendshipId }, "İstek reddedildi.")}>
                    Reddet
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="panel" aria-label="Arkadaşlar">
        <div className="panel-head">
          <h2>Arkadaşlar</h2>
          <span className="badge">{friends.length}</span>
        </div>
        {friends.length === 0 ? (
          <p className="social-empty">Henüz arkadaşın yok. Yukarıdan kullanıcı adıyla arat.</p>
        ) : (
          <ul className="social-list">
            {friends.map((f) => {
              const invited = matchOutgoing.some((m) => m.username === f.username);
              return (
                <li key={f.friendshipId} className="social-row">
                  <Link className="social-profile" href={`/social/${f.username}`}>
                    <Who {...f} />
                    <span className="social-tag">Takım ve maçlar ›</span>
                  </Link>
                  <span className="social-actions">
                    <Link className="btn btn-secondary btn-small" href={`/social/${f.username}/chat`}>
                      Mesaj{bySender[f.username] ? <b className="nav-dot is-inline">{bySender[f.username]}</b> : null}
                    </Link>
                    {confirmRemove === f.friendshipId ? (
                      <>
                        <Button variant="primary" className="btn-small" disabled={disabled} onClick={() => void friendAction(`rm:${f.friendshipId}`, { action: "remove", friendshipId: f.friendshipId }, `${f.displayName} arkadaşlıktan çıkarıldı.`)}>
                          Evet, sil
                        </Button>
                        <Button variant="secondary" className="btn-small" onClick={() => setConfirmRemove(null)}>
                          Vazgeç
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button variant="primary" className="btn-small" disabled={disabled || invited} onClick={() => void matchAction(`mi:${f.friendshipId}`, { action: "invite", friendshipId: f.friendshipId }, `${f.displayName} kişisine maç daveti gönderildi (10 dk geçerli).`)}>
                          {invited ? "Davet gönderildi" : "Maça davet et"}
                        </Button>
                        <Button variant="secondary" className="btn-small" disabled={disabled} onClick={() => setConfirmRemove(f.friendshipId)}>
                          Sil
                        </Button>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {matchOutgoing.length > 0 || outgoing.length > 0 ? (
        <section className="panel" aria-label="Gönderilenler">
          <div className="panel-head">
            <h2>Gönderdiklerin</h2>
          </div>
          <ul className="social-list">
            {matchOutgoing.map((m) => (
              <li key={m.matchId} className="social-row">
                <span className="social-who">
                  <strong>{m.displayName}</strong>
                  <small>Maç daveti · {m.minutesLeft} dk kaldı</small>
                </span>
                <Button variant="secondary" className="btn-small" disabled={disabled} onClick={() => void matchAction(`mc:${m.matchId}`, { action: "cancel", matchId: m.matchId }, "Davet iptal edildi.")}>
                  İptal
                </Button>
              </li>
            ))}
            {outgoing.map((r) => (
              <li key={r.friendshipId} className="social-row">
                <span className="social-who">
                  <strong>{r.displayName}</strong>
                  <small>@{r.username} · Arkadaşlık isteği bekliyor</small>
                </span>
                <Button variant="secondary" className="btn-small" disabled={disabled} onClick={() => void friendAction(`fc:${r.friendshipId}`, { action: "remove", friendshipId: r.friendshipId }, "İstek iptal edildi.")}>
                  İptal
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function InviteFriend({ username }: { username: string }) {
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState("");
  async function invite(linkOnly: boolean) {
    setStatus("");
    setManual("");
    const url = new URL("/register", window.location.origin).href;
    const text = `⚽ QuickBall’da kadronu kur, ilk maçını benimle oyna! Sosyal’de @${username} olarak beni ekle.`;
    if (!linkOnly && navigator.share) {
      try {
        await navigator.share({ title: "QuickBall", text, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    const value = linkOnly ? url : `${text}\n${url}`;
    try {
      await navigator.clipboard.writeText(value);
      setStatus(linkOnly ? "Link kopyalandı." : "Davet mesajı ve link kopyalandı.");
    } catch {
      setManual(value);
    }
  }
  return (
    <div style={{ marginBottom: "var(--space-4)" }}>
      <div className="social-actions">
        <Button onClick={() => void invite(false)}>Oyuna davet et</Button>
        <Button variant="secondary" onClick={() => void invite(true)}>Linki kopyala</Button>
      </div>
      <div className="social-tag" role="status">{status}</div>
      {manual && <textarea aria-label="Kopyalanacak davet" readOnly rows={4} style={{ width: "100%" }}
        value={manual} onFocus={event => event.currentTarget.select()} />}
    </div>
  );
}
