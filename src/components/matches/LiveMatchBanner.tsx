"use client";

import Link from "next/link";
import { usePulse } from "@/components/social/pulse-store";
import "./live-match.css";

/** Way back to the match in progress, on the Matches page. */
export function LiveMatchBanner() {
  const { live } = usePulse();
  return live ? (
    <Link href={live} className="panel live-banner">
      <b className="live-dot" aria-hidden="true" />
      <strong>Devam eden maçın var</strong>
      <span className="btn btn-primary btn-small">Maça dön</span>
    </Link>
  ) : null;
}
