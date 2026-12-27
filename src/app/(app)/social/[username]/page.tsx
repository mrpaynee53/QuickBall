import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MatchHistory } from "@/components/matches/MatchHistory";
import { FriendTeam } from "@/components/social/FriendTeam";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getFriendProfile } from "@/server/modules/social/friend-profile";

export const metadata: Metadata = { title: "Arkadaş profili" };
export const dynamic = "force-dynamic";

export default async function FriendPage({ params, searchParams }: { searchParams: Promise<{ view?: string }>; params: Promise<{ username: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const profile = await getFriendProfile(user.id, (await params).username);
  if (!profile) notFound();
  if ((await searchParams).view === "matches") return <>
    <Link className="btn btn-secondary btn-small" href={`/social/${profile.username}`}>‹ Takıma dön</Link>
    <MatchHistory title={`${profile.displayName} ile maçlarımız`} {...profile.history} />
  </>;
  return (
    <>
      <FriendTeam profile={profile} />
    </>
  );
}
