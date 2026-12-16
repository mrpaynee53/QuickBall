import { redirect } from "next/navigation";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { getCurrentUser } from "@/server/modules/auth/current-user";

// Decorative cards with made-up players.
const SHOWCASE = [
  { card_key: "a", player_name: "Quick", card_category: "TOTW" as const, is_holo: true, ovr: 91, positions_raw: "ST", country: "Türkiye", club: "Beşiktaş" },
  { card_key: "b", player_name: "Ball", card_category: "ICON" as const, is_holo: false, ovr: 95, positions_raw: "CAM", country: "Brazil" },
  { card_key: "c", player_name: "Rookie", card_category: "GOLD" as const, is_holo: false, ovr: 86, positions_raw: "LW", country: "France", club: "Galatasaray" },
];

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="auth-page">
      <div className="auth-showcase" aria-hidden="true">
        {SHOWCASE.map((card) => (
          <PlayerCard key={card.card_key} card={card} />
        ))}
      </div>
      {children}
    </main>
  );
}
