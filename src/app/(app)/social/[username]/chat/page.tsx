import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChatBox } from "@/components/social/ChatBox";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getThread } from "@/server/modules/social/messages";

export const metadata: Metadata = { title: "Mesajlar" };
export const dynamic = "force-dynamic";

export default async function ChatPage({ params }: { params: Promise<{ username: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { username } = await params;
  if (!(await getThread(user.id, username))) notFound();
  return (
    <>
      <div>
        <Link className="btn btn-secondary btn-small" href="/social">‹ Sosyal</Link>
      </div>
      <ChatBox username={username} invites />
    </>
  );
}
