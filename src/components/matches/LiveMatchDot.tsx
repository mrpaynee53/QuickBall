"use client";

import { usePulse } from "@/components/social/pulse-store";
import "./live-match.css";

/** Sign on the "Maçlar" menu item while a match is in progress. */
export function LiveMatchDot() {
  const { live } = usePulse();
  return live ? <b className="live-dot" role="img" aria-label="Devam eden maç var" /> : null;
}
