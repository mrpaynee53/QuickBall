import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/server/db/client";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getClaimStatuses } from "@/server/modules/claims/service";
import { CLAIM_CONFIG } from "@/server/modules/claims/claim-rules";
import { getDailyTasks } from "@/server/modules/tasks/service";
import { getSquad } from "@/server/modules/squad/service";
import { STARTER_COUNT } from "@/server/modules/squad/formations";
import { starterAverage } from "@/server/modules/squad/squad-logic";
import { DailyTasks } from "@/components/tasks/DailyTasks";
import { ClaimPanel, type ClaimInfo } from "@/components/claims/ClaimPanel";
import { BetPanel } from "@/components/bets/BetPanel";
import { ClubBadge } from "@/components/club/ClubBadge";
import { Icon, type IconName } from "@/components/ui/Icon";
import { formatCoins } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

// Always fresh: claim timers change with every claim.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [cards, status, tasks, squad] = await Promise.all([
    prisma.userCard.count({ where: { ownerId: user.id } }),
    getClaimStatuses(user.id),
    getDailyTasks(user.id),
    getSquad(user.id),
  ]);

  const starterOvrs = squad.slots.slice(0, STARTER_COUNT).flatMap((s) => (s ? [s.card.ovr] : []));
  const rating = starterAverage(starterOvrs);

  const claims: ClaimInfo[] = [
    { kind: "hourly", title: "Saatlik Claim", text: `Saatte bir ${CLAIM_CONFIG.hourly.cardCount} kart`, remainingMs: status.hourly.ready ? 0 : status.hourly.remainingMs },
    { kind: "bulk", title: "12 Saatlik Claim", text: `12 saatte bir ${CLAIM_CONFIG.bulk.cardCount} kart`, remainingMs: status.bulk.ready ? 0 : status.bulk.remainingMs },
  ];

  // One clear next step for the player.
  const nextStep =
    cards === 0
      ? { href: "/packs", label: "İlk paketini aç" }
      : starterOvrs.length < STARTER_COUNT
        ? { href: "/team", label: "Takımını tamamla" }
        : { href: "/packs", label: "Paket aç" };

  const tiles: { href: string; title: string; text: string; icon: IconName }[] = [
    { href: "/packs", title: "Paket aç", text: "Gold, özel ve Icon paketleri", icon: "packs" },
    { href: "/collection", title: "Koleksiyon", text: cards === 0 ? "Henüz kartın yok" : `${cards} kart`, icon: "collection" },
    {
      href: "/team",
      title: "Takımım",
      text: starterOvrs.length === 0 ? "İlk 11'ini kur" : `${squad.formation} formasyonu, ${starterOvrs.length}/${STARTER_COUNT} oyuncu`,
      icon: "team",
    },
    { href: "/feedback", title: "Geri bildirim", text: "Fikrini ya da hatayı yaz", icon: "box" },
  ];

  return (
    <>
      <section className="club-strip" aria-label="Kulüp özeti">
        <div className="club-strip-id">
          <ClubBadge logo={user.clubLogo} size={64} />
          <div>
            <p className="club-strip-hello">Hoş geldin, {user.displayName}</p>
            <h1>{user.clubName ?? "Takımım"}</h1>
          </div>
        </div>
        <dl className="stat-row">
          <div className="stat stat-coin">
            <dt>Coin</dt>
            <dd>{formatCoins(user.coins)}</dd>
          </div>
          <div className="stat">
            <dt>Kart</dt>
            <dd>{cards}</dd>
          </div>
          <div className="stat">
            <dt>Rating</dt>
            <dd>{rating ?? "–"}</dd>
          </div>
        </dl>
        <Link href={nextStep.href} className="btn btn-primary">
          {nextStep.label}
        </Link>
      </section>

      <ClaimPanel claims={claims} userId={user.id} />
      <BetPanel />
      <div className="grid">
        {tiles.map((t) => (
          <Link key={t.title} href={t.href} className="panel tile">
            <span className="tile-icon" aria-hidden="true">
              <Icon name={t.icon} size={26} />
            </span>
            <span className="tile-body">
              <h2>{t.title}</h2>
              <p>{t.text}</p>
            </span>
          </Link>
        ))}
      </div>
      <DailyTasks data={tasks} />
    </>
  );
}
