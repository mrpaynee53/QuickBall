import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BetPanel } from "@/components/bets/BetPanel";
import { MatchLobby } from "@/components/matches/MatchLobby";
import { ChatBox } from "@/components/social/ChatBox";
import { MatchBroadcast } from "@/components/matches/MatchBroadcast";
import "@/components/matches/scoreboard.css";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getLobby, getMatchForUser } from "@/server/modules/matches/service";

export const metadata: Metadata = { title: "Maç" };

export const dynamic = "force-dynamic";

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const lobby = await getLobby(user.id, id);
  if (lobby && lobby.startsIn === null) {
    return (
      <div className="lobby-page">
        <div className="lobby-main">
          <MatchLobby matchId={id} lobby={lobby} />
          <BetPanel matchId={id} />
        </div>
        <div className="match-chat">
          <ChatBox key={id} since={lobby.chatStart} username={lobby.opponent} />
        </div>
      </div>
    );
  }
  const match = await getMatchForUser(user.id, id);
  if (!match) notFound();
  const chat = match.opponent && match.chatStart !== null && match.chatEnd !== null
    ? <ChatBox key={id} username={match.opponent} since={match.chatStart} until={match.chatEnd} />
    : null;
  return <MatchBroadcast data={match} chat={chat} />;
}
