"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { SocialDot } from "@/components/social/SocialDot";
import { NAV_ITEMS } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="wordmark">QUICKBALL</span>
      </div>
      <nav aria-label="Ana menü">
        <ul className="nav-list">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="nav-link"
                aria-current={pathname === item.href ? "page" : undefined}
              >
                <Icon name={item.icon} />
                {item.label}
                {item.href === "/social" ? <SocialDot /> : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
