"use client";

import { useEffect, useState } from "react";
import { BottomNav } from "../shell/BottomNav";
import { usePathname } from "next/navigation";
import { FeedbackForm } from "@/components/feedback/FeedbackForm";
import { ChatBox } from "@/components/social/ChatBox";
import { usePulse } from "@/components/social/pulse-store";
import "../social/social.css";
import "./side-dock.css";

type Tab = "chat" | "feedback";
type Friend = { username: string; displayName: string };

/** Friends first, then the chat with the picked one. */
function DockChat() {
  const { bySender } = usePulse();
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [error, setError] = useState(false);
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/social/friends", { cache: "no-store" })
      .then(async (res) => (res.ok ? setFriends(((await res.json()) as { friends: Friend[] }).friends) : setError(true)))
      .catch(() => setError(true));
  }, []);

  if (username) {
    return (
      <>
        <button type="button" className="dock-back" onClick={() => setUsername(null)}>‹ Arkadaşlar</button>
        <ChatBox key={username} username={username} invites />
      </>
    );
  }
  if (error) return <p className="form-error" role="alert">Arkadaşlar yüklenemedi.</p>;
  if (!friends) return <p>Yükleniyor…</p>;
  if (friends.length === 0) return <p>Henüz arkadaşın yok. Sosyal sayfasından ekleyebilirsin.</p>;
  return (
    <ul className="social-list">
      {friends.map((f) => (
        <li key={f.username}>
          <button type="button" className="social-row dock-friend" onClick={() => setUsername(f.username)}>
            {f.displayName}
            {bySender[f.username] ? <i className="nav-dot">{bySender[f.username]}</i> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Small tabs on the edge of every page. The page underneath stays usable, e.g. while watching a match. */
export function SideDock() {
  const { unread } = usePulse();
  const [tab, setTab] = useState<Tab | null>(null);
  const pathname = usePathname();
  useEffect(() => setTab(null), [pathname]);
  // The feedback form stays mounted once opened, so a half-written text is not lost by closing the panel.
  const [wrote, setWrote] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setTab(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggle(next: Tab) {
    if (next === "feedback") setWrote(true);
    setTab((current) => (current === next ? null : next));
  }

  return (
    <>
      <BottomNav onPanel={(next) => { if (next === "feedback") setWrote(true); setTab(next); }} panel={tab} />
      <div className={`dock-tabs${tab ? " is-open" : ""}`}>
        <button type="button" aria-expanded={tab === "chat"} onClick={() => toggle("chat")}>
          Sohbet
          {unread ? <i className="nav-dot">{unread}</i> : null}
        </button>
        <button type="button" aria-expanded={tab === "feedback"} onClick={() => toggle("feedback")}>Geri bildirim</button>
      </div>
      <aside className="dock-panel" hidden={!tab} aria-label={tab === "chat" ? "Sohbet" : "Geri bildirim"}>
        <div className="dock-head">
          <strong>{tab === "chat" ? "Sohbet" : "Geri bildirim"}</strong>
          <button type="button" aria-label="Kapat" onClick={() => setTab(null)}>✕</button>
        </div>
        {tab === "chat" ? <DockChat /> : null}
        {wrote ? <div hidden={tab !== "feedback"}><FeedbackForm /></div> : null}
      </aside>
    </>
  );
}
