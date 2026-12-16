import { timingSafeEqual } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { prisma } from "@/server/db/client";
import { BCRYPT_ROUNDS, RATE_LIMITS, SESSION_TTL_MS } from "@/lib/config";
import { generateSessionToken, hashSessionToken } from "@/lib/session-token";
import { normalizeUsername, validatePassword, validateUsername } from "@/lib/validation";
import { STARTING_BALANCE } from "@/server/modules/economy/economy-logic";
import { consumeRateLimit, resetRateLimit } from "./rate-limit";

export type ServiceResult<T> = { ok: true; value: T } | { ok: false; error: string; status: number };

export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  createdAt: Date;
  clubName: string | null;
  clubLogo: string | null;
  coins: number;
};

const TOO_MANY = "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.";
const BAD_CREDENTIALS = "Kullanıcı adı veya şifre hatalı.";

// Compared against when the username does not exist, so response time does not reveal valid usernames.
let dummyHashPromise: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hash("dummy-password-for-timing", BCRYPT_ROUNDS);
  return dummyHashPromise;
}

function inviteCodeMatches(provided: unknown, expected: string): boolean {
  if (typeof provided !== "string") return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function createSession(userId: string): Promise<string> {
  const token = generateSessionToken();
  await prisma.session.create({
    data: {
      tokenHash: hashSessionToken(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  return token;
}

export async function registerUser(input: {
  username: unknown;
  password: unknown;
  inviteCode: unknown;
  ip: string;
}): Promise<ServiceResult<{ token: string }>> {
  const rl = RATE_LIMITS.registerIp;
  if (!(await consumeRateLimit(`register:ip:${input.ip}`, rl.max, rl.windowMs))) {
    return { ok: false, error: TOO_MANY, status: 429 };
  }

  const requiredCode = process.env.REGISTRATION_INVITE_CODE?.trim();
  if (requiredCode && !inviteCodeMatches(input.inviteCode, requiredCode)) {
    return { ok: false, error: "Davet kodu hatalı.", status: 403 };
  }

  const u = validateUsername(input.username);
  if (!u.ok) return { ok: false, error: u.error, status: 400 };
  const p = validatePassword(input.password);
  if (!p.ok) return { ok: false, error: p.error, status: 400 };

  const passwordHash = await hash(p.value, BCRYPT_ROUNDS);
  // Display name starts as the name the person typed (original casing); it is editable later.
  const displayName =
    typeof input.username === "string" ? input.username.trim() : u.value;

  try {
    const user = await prisma.user.create({
      data: {
        username: u.value,
        displayName,
        passwordHash,
        // Starting balance (GAME_DESIGN.md section 9), written to the ledger in the same create.
        coins: STARTING_BALANCE,
        coinTransactions: {
          create: { amount: STARTING_BALANCE, balanceAfter: STARTING_BALANCE, type: "STARTING_BALANCE", reference: "registration" },
        },
      },
      select: { id: true },
    });
    const token = await createSession(user.id);
    return { ok: true, value: { token } };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { ok: false, error: "Bu kullanıcı adı alınmış.", status: 409 };
    }
    throw e;
  }
}

export async function loginUser(input: {
  username: unknown;
  password: unknown;
  ip: string;
}): Promise<ServiceResult<{ token: string }>> {
  const username = normalizeUsername(input.username);
  const password = typeof input.password === "string" ? input.password : "";
  if (!username || !password) return { ok: false, error: BAD_CREDENTIALS, status: 400 };

  const ipLimit = RATE_LIMITS.loginIp;
  const userLimit = RATE_LIMITS.loginUser;
  const userKey = `login:user:${username}`;
  const ipOk = await consumeRateLimit(`login:ip:${input.ip}`, ipLimit.max, ipLimit.windowMs);
  const userOk = await consumeRateLimit(userKey, userLimit.max, userLimit.windowMs);
  if (!ipOk || !userOk) return { ok: false, error: TOO_MANY, status: 429 };

  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true, passwordHash: true },
  });
  const valid = await compare(password, user ? user.passwordHash : await getDummyHash());
  if (!user || !valid) return { ok: false, error: BAD_CREDENTIALS, status: 401 };

  await resetRateLimit(userKey);
  const token = await createSession(user.id);
  return { ok: true, value: { token } };
}

export async function logoutByToken(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}

export async function getUserByToken(token: string): Promise<SessionUser | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: {
      id: true,
      expiresAt: true,
      user: { select: { id: true, username: true, displayName: true, createdAt: true, coins: true, clubName: true, clubLogo: true } },
    },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  return session.user;
}
