import { redirect } from "next/navigation";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { getCurrentUser } from "@/server/modules/auth/current-user";

// Use existing illustrated portraits. This showcase never grants inventory.
const SHOWCASE = [
  { card_key: "thunderstruck_mohamed_salah_90_true", player_name: "Salah", card_category: "THUNDERSTRUCK", is_holo: true, ovr: 90, positions_raw: "RW", country: "Egypt", club: "Liverpool" },
  { card_key: "icon_pele_95_false", player_name: "Pelé", card_category: "ICON", is_holo: false, ovr: 95, positions_raw: "CAM", country: "Brazil" },
  { card_key: "gold_erling_haaland_91_false", player_name: "Haaland", card_category: "GOLD", is_holo: false, ovr: 91, positions_raw: "ST", country: "Norway", club: "Manchester City" },
] as const;

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="auth-page">
      <div className="qb-stage" aria-hidden="true">
        <div className="qb-logo">QUICK<span>BALL</span></div>
        <div className="auth-showcase">
        {SHOWCASE.map((card) => (
          <PlayerCard key={card.card_key} card={card} />
        ))}
      </div>
      </div>
      {children}
    </main>
  );
}
