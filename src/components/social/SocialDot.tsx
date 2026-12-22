"use client";

import { usePulse } from "./pulse-store";
import "./social.css";

export function SocialDot() {
  const { unread } = usePulse();
  return unread ? <b className="nav-dot" aria-label={`${unread} yeni bildirim`}>{unread > 9 ? "9+" : unread}</b> : null;
}
