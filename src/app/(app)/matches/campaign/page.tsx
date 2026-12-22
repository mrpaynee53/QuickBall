import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CampaignBoard } from "@/components/campaign/CampaignBoard";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getCampaignOverview } from "@/server/modules/matches/campaign-service";

export const metadata: Metadata = { title: "Kampanya" };

// Always fresh: unlocks and wait timers change with every match.
export const dynamic = "force-dynamic";

export default async function CampaignPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const overview = await getCampaignOverview(user.id);

  return (
    <>
      <div className="page-head">
        <h1>Kampanya</h1>
        <p>{overview.highestCleared}/50 level geçildi. <Link href="/matches">Maçlara dön</Link></p>
      </div>
      <CampaignBoard overview={overview} />
    </>
  );
}
