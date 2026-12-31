"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { usePulse } from "@/components/social/pulse-store";
import "./live-match.css";

/** Show online matches across tabs. Keep campaign reminders on the Matches page. */
export function LiveMatchBanner() {
  const { live } = usePulse();
  const path = usePathname();
  if (!live || path === live || (live.startsWith("/matches/campaign/") && path !== "/matches")) return null;
  return (
    <Link href={live} prefetch={false} className="panel live-banner">
      <b className="live-dot" aria-hidden="true" />
      <strong>Devam eden maçın var</strong>
      <span className="btn btn-primary btn-small">Maça dön</span>
    </Link>
  );
}
