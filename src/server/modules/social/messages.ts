// Direct messages between accepted friends. Server only.
import { prisma } from "@/server/db/client";
import { listInvites } from "@/server/modules/matches/service";
import { pairKey } from "./social-logic";

async function friendOf(userId: string, username: string) {
  const other = await prisma.user.findUnique({ where: { username }, select: { id: true, displayName: true } });
  if (!other) return null;
  const f = await prisma.friendship.findUnique({ where: { pairKey: pairKey(userId, other.id) }, select: { id: true, status: true } });
  return f?.status === "ACCEPTED" ? { ...other, friendshipId: f.id } : null;
}

/** The last 50 messages with a friend plus any open match invite between the two. Marks incoming ones read. */
export async function getThread(userId: string, username: string) {
  const friend = await friendOf(userId, username);
  if (!friend) return null;
  await prisma.message.updateMany({ where: { senderId: friend.id, recipientId: userId, readAt: null }, data: { readAt: new Date() } });
  const [rows, invites] = await Promise.all([
    prisma.message.findMany({
      where: { OR: [{ senderId: userId, recipientId: friend.id }, { senderId: friend.id, recipientId: userId }] },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, senderId: true, body: true, createdAt: true },
    }),
    listInvites(userId),
  ]);
  return {
    displayName: friend.displayName,
    friendshipId: friend.friendshipId,
    incomingInvite: invites.incoming.find((i) => i.username === username)?.matchId ?? null,
    outgoingInvite: invites.outgoing.find((i) => i.username === username)?.matchId ?? null,
    messages: rows.reverse().map((r) => ({ id: r.id, mine: r.senderId === userId, body: r.body, at: r.createdAt.toISOString() })),
  };
}

export type Thread = NonNullable<Awaited<ReturnType<typeof getThread>>>;

export async function sendMessage(userId: string, username: string, body: string): Promise<boolean> {
  const friend = await friendOf(userId, username);
  if (!friend) return false;
  await prisma.message.create({ data: { senderId: userId, recipientId: friend.id, body } });
  return true;
}

/** Unread messages per sender and the number of open match invites: what the Social badge shows. */
export async function getUnread(userId: string) {
  const [rows, invites] = await Promise.all([
    prisma.message.findMany({ where: { recipientId: userId, readAt: null }, take: 100, select: { sender: { select: { username: true } } } }),
    prisma.match.count({ where: { awayUserId: userId, status: "INVITED", expiresAt: { gt: new Date() } } }),
  ]);
  const bySender: Record<string, number> = {};
  for (const r of rows) bySender[r.sender.username] = (bySender[r.sender.username] ?? 0) + 1;
  return { unread: rows.length + invites, bySender };
}
