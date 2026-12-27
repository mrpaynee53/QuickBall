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

export default async function CareerPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const overview = await getCampaignOverview(user.id);

  return (
    <>
      <div className="page-head">
        <h1>Level Yolu</h1>
        <p>{overview.highestCleared}/{overview.levels.length} seviye tamamlandı. Rakibini seç.</p>
        <Link className="btn btn-secondary btn-small" href="/matches">‹ Maçlar</Link>
      </div>
      <LiveMatchBanner />
      <LevelPath overview={overview} />
    </>
  );
}
