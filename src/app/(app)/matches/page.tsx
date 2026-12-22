import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CampaignBoard } from "@/components/campaign/CampaignBoard";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getCampaignOverview } from "@/server/modules/matches/campaign-service";

export const metadata: Metadata = { title: "Maçlar" };

// Always fresh: unlocks and wait timers change with every match.
export const dynamic = "force-dynamic";

export default async function MatchesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const overview = await getCampaignOverview(user.id);

  return (
    <>
      <div className="page-head">
        <h1>Maçlar</h1>
        <p>50 levellik kampanya · {overview.highestCleared}/50 level geçildi.</p>
      </div>
      <CampaignBoard overview={overview} />
    </>
  );
}
