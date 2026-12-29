import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LiveMatchBanner } from "@/components/matches/LiveMatchBanner";
import { LevelPath } from "@/components/campaign/LevelPath";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getCampaignOverview } from "@/server/modules/matches/campaign-service";

export const metadata: Metadata = { title: "Level Yolu" };

// Always fresh: unlocks change with every match.
export const dynamic = "force-dynamic";

export default async function CareerPage({ searchParams }: { searchParams: Promise<{ bolum?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const overview = await getCampaignOverview(user.id);

  const open = overview.highestCleared >= 50;
  const prestige = open && (await searchParams).bolum !== "1";
  const offset = prestige ? 50 : 0;
  const chapter = {
    highestCleared: Math.min(50, overview.highestCleared - offset),
    levels: overview.levels.slice(offset, offset + 50),
  };
  return (
    <>
      <div className="page-head">
        <h1>Level Yolu</h1>
        <p>{chapter.highestCleared}/50 seviye tamamlandı.</p>
        <Link className="btn btn-secondary btn-small" href="/matches">‹ Maçlar</Link>
      </div>
      <LiveMatchBanner />
      <nav className="chapter-nav" aria-label="Kariyer bölümü">
        <Link href="/matches/career?bolum=1" aria-current={!prestige ? "page" : undefined}>Bölüm 1 {open && "✓"}</Link>
        {open ? <Link href="/matches/career?bolum=2" aria-current={prestige ? "page" : undefined}>
          Prestij 1 {overview.highestCleared === 100 && "★"}
        </Link> : <span>Prestij 1 · Kilitli</span>}
      </nav>
      <p className="chapter-note">{prestige
        ? "Rakip gücü 95’ten 112,3’e çıkar. Kartlar +3 OVR (en fazla 99). İlk galibiyette %50 fazla coin, her 10 seviyede bir kart. Şartlar yalnızca ilk 11 için geçerli."
        : open ? "Bölüm 1 tamamlandı. Prestij 1 açık." : "Prestij 1 için 50 seviyeyi tamamla."}</p>
      <LevelPath overview={chapter} />
    </>
  );
}
