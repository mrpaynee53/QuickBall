import { DraftAction } from "@/components/draft/DraftAction";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MatchBroadcast } from "@/components/matches/MatchBroadcast";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getDraftMatch } from "@/server/modules/draft/service";

export const metadata: Metadata = { title: "Draft maçı" };
export const dynamic = "force-dynamic";

export default async function DraftMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const match = await getDraftMatch(user.id, id);
  if (!match) notFound();
  return (
    <>
      <Link className="btn btn-secondary btn-small" href="/draft">‹ Draft’a dön</Link>
      <MatchBroadcast data={match} afterMatch={<DraftAction matchId={id} {...match.draftAction} />} />
    </>
  );
}
