"use client";

import { useEffect } from "react";
import { isSkipped, setPulse, type Pulse } from "@/components/social/pulse-store";

/** Poll for badges and the return link without navigating other tabs. */
export function LiveMatchWatcher() {
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/social/pulse", { cache: "no-store" });
        if (!res.ok) return;
        const { live, unread, bySender, coins } = (await res.json()) as Pulse;
        setPulse({ unread, bySender, coins, live: live && !isSkipped(live.split("/").pop()!) ? live : null });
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
  }, []);

  return null;
}
