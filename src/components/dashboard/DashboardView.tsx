import { Icon } from "@/components/ui/Icon";
import Link from "next/link";
import { BetPanel } from "@/components/bets/BetPanel";
import { ClaimPanel, type ClaimInfo } from "@/components/claims/ClaimPanel";
import { ClubBadge } from "@/components/club/ClubBadge";
import { DailyTasks } from "@/components/tasks/DailyTasks";
import { WeeklyTasks } from "@/components/tasks/WeeklyTasks";
import { formatCoins } from "@/lib/format";
import type { DailyTasks as DailyTasksData } from "@/server/modules/tasks/tasks-logic";
import "./dashboard.css";

const STARTERS = 11;

export function DashboardView(p: {
  userId: string; displayName: string; clubName: string | null; clubLogo: string | null; coins: number; cards: number;
  rating: number | null; chemistry: number; starters: number; formation: string; claims: ClaimInfo[];
  tasks: DailyTasksData & { rewardClaimed?: boolean };
  weekly: Parameters<typeof WeeklyTasks>[0]["data"];
}) {
  // One clear next step for the player.
  const nextStep =
    p.cards === 0
      ? { href: "/packs", label: "İlk paketini aç" }
      : p.starters < STARTERS
        ? { href: "/team", label: "Takımını tamamla" }
        : { href: "/matches", label: "Maça çık" };
  const tiles = [
    { href: "/packs", title: "Paket aç", icon: "packs" as const, text: "Gold, özel ve Icon paketleri" },
    { href: "/collection", title: "Koleksiyon", icon: "collection" as const, text: p.cards === 0 ? "Henüz kartın yok" : `${p.cards} kart` },
    { href: "/team", title: "Takımım", icon: "team" as const, text: p.starters === 0 ? "İlk 11'ini kur" : `${p.formation} formasyonu, ${p.starters}/${STARTERS} oyuncu` },
  ];
  const stats = [
    { label: "Coin", value: formatCoins(p.coins), tone: "gold" },
    { label: "Kart", value: p.cards, tone: "" },
    { label: "Ort. reyting", value: p.rating ?? "–", tone: "accent" },
    { label: "Kimya", value: p.chemistry, tone: "good", suffix: "/100" },
  ];

  return (
    <div className="dash">
      <section className="dash-hero" aria-label="Kulüp özeti">
        <div className="dash-club">
          <ClubBadge logo={p.clubLogo} size={48} />
          <div>
            <p>Hoş geldin, <b>{p.displayName}</b></p>
            <h1>{p.clubName ?? "Takımım"}</h1>
          </div>
        </div>
        <dl className="dash-stats">
          {stats.map((s) => (
            <div key={s.label} className={s.tone}>
              <dt>{s.label}</dt>
              <dd>{s.value}{s.suffix ? <small>{s.suffix}</small> : null}</dd>
            </div>
          ))}
        </dl>
        <Link href={nextStep.href} className="btn btn-primary">{nextStep.label} <span aria-hidden="true">→</span></Link>
      </section>

      <div className="dash-main">
        <ClaimPanel claims={p.claims} />
        <BetPanel />
      </div>
      <div className="dash-side">
        <DailyTasks data={p.tasks} />
        <WeeklyTasks data={p.weekly} />
      </div>

      <nav className="dash-tiles" aria-label="Kısayollar">
        {tiles.map((t) => (
          <Link key={t.title} href={t.href} className={t.href === "/team" ? "is-key" : undefined}>
            <Icon name={t.icon} size={28} />
            <strong>{t.title}</strong>
            <span>{t.text}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
