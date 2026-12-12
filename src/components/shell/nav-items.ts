import type { IconName } from "@/components/ui/Icon";

export const NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/team", label: "Team", icon: "team" },
  { href: "/market", label: "Market", icon: "market" },
  { href: "/packs", label: "Packs", icon: "packs" },
  { href: "/collection", label: "Collection", icon: "collection" },
  { href: "/matches", label: "Matches", icon: "matches" },
];
