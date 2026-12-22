"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Opens a friend match as soon as it starts, on whatever page the player is. Each match only once. */
export function LiveMatchWatcher() {
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
  path.current = pathname;

  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/social/matches/live", { cache: "no-store" });
        const { matchId } = (await res.json()) as { matchId?: string | null };
        if (!matchId || sessionStorage.getItem("qb_live") === matchId) return;
        sessionStorage.setItem("qb_live", matchId);
        if (path.current !== `/matches/${matchId}`) router.push(`/matches/${matchId}`);
      } catch {
        // no connection: try again on the next tick
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [router]);

  return null;
}
