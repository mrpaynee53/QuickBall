import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MatchBroadcast } from "@/components/matches/MatchBroadcast";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getMatchForUser } from "@/server/modules/matches/service";

export const metadata: Metadata = { title: "Maç" };

export const dynamic = "force-dynamic";

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const match = await getMatchForUser(user.id, id);
  if (!match) notFound();
  return <MatchBroadcast data={match} />;
}
