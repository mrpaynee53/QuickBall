"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { isSkipped, setPulse, type Pulse } from "@/components/social/pulse-store";

/** Keeps the Social badge fresh and opens a friend match as soon as it is accepted. Each match only once. */
export function LiveMatchWatcher() {
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
  path.current = pathname;

  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/social/pulse", { cache: "no-store" });
        if (!res.ok) return;
        const { matchId, live, unread, bySender, coins } = (await res.json()) as Pulse & { matchId: string | null };
        setPulse({ unread, bySender, coins, live: live && !isSkipped(live.split("/").pop()!) ? live : null });
        if (!matchId || sessionStorage.getItem("qb_live") === matchId) return;
        sessionStorage.setItem("qb_live", matchId);
        if (path.current !== `/matches/${matchId}`) router.push(`/matches/${matchId}`);
      } catch {
        // no connection: try again on the next tick
      }
    };
    void check();
    const timer = setInterval(check, 2000);
    window.addEventListener("qb:pulse", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("qb:pulse", check);
    };
  }, [router]);

  return null;
}
