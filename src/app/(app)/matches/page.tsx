import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LiveMatchBanner } from "@/components/matches/LiveMatchBanner";
import { LevelPath } from "@/components/campaign/LevelPath";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getCampaignOverview } from "@/server/modules/matches/campaign-service";

export const metadata: Metadata = { title: "Maçlar" };

// Always fresh: unlocks change with every match.
export const dynamic = "force-dynamic";

export default async function MatchesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const overview = await getCampaignOverview(user.id);

  return (
    <>
      <div className="page-head">
        <h1>Maçlar</h1>
        <p>{overview.highestCleared}/50 level geçildi. Bir takıma dokun.</p>
        <Link className="btn btn-secondary btn-small" href="/matches/history">Maç geçmişi</Link>
        <Link className="btn btn-primary btn-small" href="/draft">FUT Draft</Link>
      </div>
      <LiveMatchBanner />
      <LevelPath overview={overview} />
    </>
  );
}
