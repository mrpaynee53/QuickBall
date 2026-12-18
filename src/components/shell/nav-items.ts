import type { IconName } from "@/components/ui/Icon";

export const NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Ana sayfa", icon: "dashboard" },
  { href: "/team", label: "Takım", icon: "team" },
  { href: "/market", label: "Market", icon: "market" },
  { href: "/packs", label: "Paketler", icon: "packs" },
  { href: "/collection", label: "Koleksiyon", icon: "collection" },
  { href: "/matches", label: "Maçlar", icon: "matches" },
  { href: "/social", label: "Sosyal", icon: "social" },
];
