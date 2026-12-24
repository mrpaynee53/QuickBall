import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MatchBroadcast } from "@/components/matches/MatchBroadcast";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getCampaignMatch } from "@/server/modules/matches/campaign-service";

export const metadata: Metadata = { title: "Kampanya maçı" };

export const dynamic = "force-dynamic";

export default async function CampaignMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const match = await getCampaignMatch(user.id, id);
  if (!match) notFound();
  return <MatchBroadcast data={match} nextHref={match.nextHref} />;
}
