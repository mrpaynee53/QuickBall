import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MatchHistory } from "@/components/matches/MatchHistory";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { listHistory } from "@/server/modules/matches/service";

export const metadata: Metadata = { title: "Maç geçmişi" };
export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <MatchHistory title="Maç geçmişi" {...await listHistory(user.id)} />;
}
