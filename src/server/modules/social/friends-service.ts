// Friends: search by username, requests, accept / reject, remove. Server only.
// Users are never exposed by id: the client talks about friendships (by friendship id) and usernames.
import { prisma } from "@/server/db/client";
import { validateUsername } from "@/lib/validation";
import { BOT_PASSWORD_MARKER, MAX_PENDING_REQUESTS, SEARCH_LIMIT, pairKey, parseSearchQuery, type FriendAction } from "./social-logic";

type Fail = { ok: false; error: string; status: number };
export type Result<T> = { ok: true; value: T } | Fail;
const fail = (error: string, status: number): Fail => ({ ok: false, error, status });
const ok = <T>(value: T): Result<T> => ({ ok: true, value });

const USER_SELECT = { username: true, displayName: true, clubName: true } as const;

export type Relation = "none" | "friend" | "sent" | "received";
export type SearchHit = { username: string; displayName: string; clubName: string | null; relation: Relation };
export type FriendRow = { friendshipId: string; username: string; displayName: string; clubName: string | null };

/** Players whose username starts with the text (at least 3 characters). Never returns the caller. */
export async function searchPlayers(userId: string, raw: unknown): Promise<Result<SearchHit[]>> {
  const q = parseSearchQuery(raw);
  if (!q) return fail("Kullanıcı adı en az 3 karakter olmalı (harf, rakam ve alt çizgi).", 400);

  const users = await prisma.user.findMany({
    where: { username: { startsWith: q }, id: { not: userId }, passwordHash: { not: BOT_PASSWORD_MARKER } },
    orderBy: { username: "asc" },
    take: SEARCH_LIMIT,
    select: { id: true, ...USER_SELECT },
  });
  const ids = users.map((u) => u.id);
  const rows =
    ids.length === 0
      ? []
      : await prisma.friendship.findMany({
          where: { OR: [{ requesterId: userId, addresseeId: { in: ids } }, { addresseeId: userId, requesterId: { in: ids } }] },
          select: { requesterId: true, addresseeId: true, status: true },
        });
  const relationOf = new Map<string, Relation>();
  for (const r of rows) {
    const other = r.requesterId === userId ? r.addresseeId : r.requesterId;
    relationOf.set(other, r.status === "ACCEPTED" ? "friend" : r.requesterId === userId ? "sent" : "received");
  }
  return ok(
    users.map((u) => ({
      username: u.username,
      displayName: u.displayName,
      clubName: u.clubName,
      relation: relationOf.get(u.id) ?? "none",
    })),
  );
}

async function sendRequest(userId: string, rawUsername: string): Promise<Result<{ done: true }>> {
  const u = validateUsername(rawUsername);
  if (!u.ok) return fail(u.error, 400);
  const target = await prisma.user.findUnique({ where: { username: u.value }, select: { id: true, passwordHash: true } });
  if (!target || target.passwordHash === BOT_PASSWORD_MARKER) return fail("Bu kullanıcı adıyla oyuncu bulunamadı.", 404);
  if (target.id === userId) return fail("Kendine arkadaşlık isteği gönderemezsin.", 400);

  const key = pairKey(userId, target.id);
  const existing = await prisma.friendship.findUnique({ where: { pairKey: key }, select: { status: true, requesterId: true } });
  if (existing) {
    if (existing.status === "ACCEPTED") return fail("Zaten arkadaşsınız.", 409);
    if (existing.requesterId === userId) return fail("Bu oyuncuya zaten istek gönderdin.", 409);
    return fail("Bu oyuncu sana zaten istek göndermiş. Sosyal ekranından kabul edebilirsin.", 409);
  }
  const pending = await prisma.friendship.count({ where: { requesterId: userId, status: "PENDING" } });
  if (pending >= MAX_PENDING_REQUESTS) return fail("Çok fazla cevapsız isteğin var. Birini iptal et ya da bekle.", 429);

  try {
    await prisma.friendship.create({ data: { requesterId: userId, addresseeId: target.id, pairKey: key } });
  } catch (e) {
    // Two requests at the same moment: the unique pairKey lets only one through.
    if ((e as { code?: string }).code === "P2002") return fail("Bu oyuncuyla zaten bir arkadaşlık kaydı var.", 409);
    throw e;
  }
  return ok({ done: true });
}

async function respond(userId: string, friendshipId: string, accept: boolean): Promise<Result<{ done: true }>> {
  // Only the person who RECEIVED the request can answer it, and only while it is pending.
  const where = { id: friendshipId, addresseeId: userId, status: "PENDING" as const };
  const res = accept
    ? await prisma.friendship.updateMany({ where, data: { status: "ACCEPTED", respondedAt: new Date() } })
    : await prisma.friendship.deleteMany({ where });
  return res.count === 1 ? ok({ done: true }) : fail("İstek bulunamadı.", 404);
}

/** Cancels an outgoing request or removes a friend (either side). Open match invites between them are cancelled. */
async function remove(userId: string, friendshipId: string): Promise<Result<{ done: true }>> {
  return prisma.$transaction(async (tx): Promise<Result<{ done: true }>> => {
    const fr = await tx.friendship.findFirst({
      where: { id: friendshipId, OR: [{ requesterId: userId }, { addresseeId: userId }] },
      select: { requesterId: true, addresseeId: true },
    });
    if (!fr) return fail("Kayıt bulunamadı.", 404);
    const removed = await tx.friendship.deleteMany({ where: { id: friendshipId } });
    if (removed.count !== 1) return fail("Kayıt bulunamadı.", 404);
    await tx.match.updateMany({
      where: {
        status: "INVITED",
        OR: [
          { homeUserId: fr.requesterId, awayUserId: fr.addresseeId },
          { homeUserId: fr.addresseeId, awayUserId: fr.requesterId },
        ],
      },
      data: { status: "CANCELLED" },
    });
    return ok({ done: true });
  });
}

export async function runFriendAction(userId: string, a: FriendAction): Promise<Result<{ done: true }>> {
  switch (a.action) {
    case "request":
      return sendRequest(userId, a.username);
    case "accept":
      return respond(userId, a.friendshipId, true);
    case "reject":
      return respond(userId, a.friendshipId, false);
    case "remove":
      return remove(userId, a.friendshipId);
  }
}

/** Friends, requests received and requests sent, for the Social page. Read only. */
export async function listSocial(userId: string) {
  const rows = await prisma.friendship.findMany({
    where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      requesterId: true,
      requester: { select: USER_SELECT },
      addressee: { select: USER_SELECT },
    },
  });
  const friends: FriendRow[] = [];
  const incoming: FriendRow[] = [];
  const outgoing: FriendRow[] = [];
  for (const r of rows) {
    const mine = r.requesterId === userId;
    const other = mine ? r.addressee : r.requester;
    const row: FriendRow = { friendshipId: r.id, username: other.username, displayName: other.displayName, clubName: other.clubName };
    if (r.status === "ACCEPTED") friends.push(row);
    else (mine ? outgoing : incoming).push(row);
  }
  friends.sort((a, b) => a.displayName.localeCompare(b.displayName, "tr"));
  return { friends, incoming, outgoing };
}
