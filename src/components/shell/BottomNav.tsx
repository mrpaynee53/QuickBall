"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { SocialDot } from "@/components/social/SocialDot";
import { LiveMatchDot } from "@/components/matches/LiveMatchDot";
import { NAV_ITEMS } from "./nav-items";

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="Ana menü">
      {NAV_ITEMS.map((item) => (
        <Link key={item.href} href={item.href} aria-current={pathname === item.href || pathname.startsWith(item.href + "/") || (item.href === "/matches" && pathname === "/draft") ? "page" : undefined}>
          <Icon name={item.icon} size={22} />
          {item.label}
          {item.href === "/social" ? <SocialDot /> : null}
          {item.href === "/matches" ? <LiveMatchDot /> : null}
        </Link>
      ))}
    </nav>
  );
}
