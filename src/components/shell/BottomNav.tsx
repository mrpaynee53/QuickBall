"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { SocialDot } from "@/components/social/SocialDot";
import { LiveMatchDot } from "@/components/matches/LiveMatchDot";
import { NAV_ITEMS } from "./nav-items";

const primary = ["/dashboard", "/team", "/matches", "/collection"];
const shortcuts = primary.map(href => NAV_ITEMS.find(item => item.href === href)!);
const more = NAV_ITEMS.filter(item => !primary.includes(item.href));
type Panel = "chat" | "feedback" | null;

export function BottomNav({ onPanel, panel }: { onPanel: (panel: Panel) => void; panel: Panel }) {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const active = (href: string) => pathname === href || pathname.startsWith(href + "/") ||
    (href === "/matches" && pathname === "/draft");

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1100px)");
    const close = () => menu.current?.close();
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  function select(next: Panel) {
    menu.current?.close();
    onPanel(next);
  }

  return (
    <>
      <nav className="bottom-nav" aria-label="Ana menü">
        {shortcuts.map(item => (
          <Link key={item.href} href={item.href} onClick={() => onPanel(null)}
            aria-current={active(item.href) && !panel ? "page" : undefined}>
            <Icon name={item.icon} />
            {item.href === "/collection" ? "Kartlar" : item.label}
            {item.href === "/matches" && <LiveMatchDot />}
          </Link>
        ))}
        <button type="button" className="qb-more" aria-haspopup="dialog"
          data-active={!!panel || more.some(item => active(item.href))}
          onClick={() => menu.current?.showModal()}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Menü<SocialDot />
        </button>
      </nav>
      <dialog className="qb-menu" ref={menu} aria-label="Menü"
        onClick={e => { if (e.target === e.currentTarget) menu.current?.close(); }}>
        <div>
          <header>Menü<button type="button" aria-label="Menüyü kapat" onClick={() => menu.current?.close()}>✕</button></header>
          <div className="qb-shortcuts">
            {more.map(item => (
              <Link key={item.href} href={item.href} onClick={() => select(null)}
                aria-current={active(item.href) ? "page" : undefined}>
                <Icon name={item.icon} size={26} />{item.label}
                {item.href === "/social" && <SocialDot />}
              </Link>
            ))}
          </div>
          <button type="button" onClick={() => select("chat")}>Sohbet<span aria-hidden="true">›</span></button>
          <button type="button" onClick={() => select("feedback")}>Geri bildirim<span aria-hidden="true">›</span></button>
        </div>
      </dialog>
    </>
  );
}
