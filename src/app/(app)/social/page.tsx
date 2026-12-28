import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SocialBoard } from "@/components/social/SocialBoard";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { isDevGrantUser } from "@/server/modules/inventory/dev-grant-logic";
import { listInvites } from "@/server/modules/matches/service";
import { listSocial } from "@/server/modules/social/friends-service";

export const metadata: Metadata = { title: "Sosyal" };

// Always fresh: requests and invites change all the time.
export const dynamic = "force-dynamic";

export default async function SocialPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [social, invites] = await Promise.all([listSocial(user.id), listInvites(user.id)]);
  return (
    <>
      <div className="page-head">
        <h1>Sosyal</h1>
        <p>Arkadaşlarını ekle, maç daveti gönder.</p>
      </div>
      <SocialBoard
        username={user.username}
        friends={social.friends}
        incoming={social.incoming}
        outgoing={social.outgoing}
        matchIncoming={invites.incoming}
        matchOutgoing={invites.outgoing}
        matchReady={invites.ready}
        canPlayBot={isDevGrantUser(user.username, process.env.DEV_GRANT_USERNAME)} // TEMPORARY test bot
      />
    </>
  );
}
