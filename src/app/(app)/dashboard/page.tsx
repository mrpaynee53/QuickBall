import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/server/db/client";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getClaimStatuses } from "@/server/modules/claims/service";
import { CLAIM_CONFIG } from "@/server/modules/claims/claim-rules";
import { getDailyTasks } from "@/server/modules/tasks/service";
import { DailyTasks } from "@/components/tasks/DailyTasks";
import { ClaimPanel, type ClaimInfo } from "@/components/claims/ClaimPanel";

export const metadata: Metadata = { title: "Dashboard" };

// Always fresh: claim timers change with every claim.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const cards = user ? await prisma.userCard.count({ where: { ownerId: user.id } }) : 0;
  const status = user ? await getClaimStatuses(user.id) : null;
  const claims: ClaimInfo[] = status
    ? [
        { kind: "hourly", title: "Saatlik Claim", text: `Saatte bir ${CLAIM_CONFIG.hourly.cardCount} kart`, remainingMs: status.hourly.ready ? 0 : status.hourly.remainingMs },
        { kind: "bulk", title: "12 Saatlik Claim", text: `12 saatte bir ${CLAIM_CONFIG.bulk.cardCount} kart`, remainingMs: status.bulk.ready ? 0 : status.bulk.remainingMs },
      ]
    : [];
  const tasks = user ? await getDailyTasks(user.id) : null;
  const tiles = [
    { href: "/packs", title: "Paket aç", text: "Gold, özel ve Icon paketleri" },
    { href: "/collection", title: "Koleksiyon", text: `${cards} kart` },
    { href: "/team", title: "Takımım", text: "İlk 11'ini kur" },
  ];

  return (
    <>
      <section className="hero">
        <h1>Hoş geldin, {user?.displayName}</h1>
        <p>Paket aç, yeni kartlar kazan, takımını güçlendir.</p>
        <Link href="/packs" className="btn btn-primary">
          Paketlere git
        </Link>
      </section>
      {claims.length > 0 ? <ClaimPanel claims={claims} userId={user!.id} /> : null}
      {tasks ? <DailyTasks data={tasks} /> : null}
      <div className="grid">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className="panel tile">
            <h2>{t.title}</h2>
            <p>{t.text}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
