// Central, non-secret configuration. Values here are technical (security), not game mechanics.

export const SESSION_COOKIE_NAME = "qb_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export const RATE_LIMITS = {
  // per IP
  loginIp: { max: 20, windowMs: 15 * 60 * 1000 },
  // per username (protects one account from guessing)
  loginUser: { max: 8, windowMs: 15 * 60 * 1000 },
  // per IP
  registerIp: { max: 5, windowMs: 60 * 60 * 1000 },
  // per user: pack buying, Keep/Sell and card selling
  economyUser: { max: 60, windowMs: 60 * 1000 },
} as const;

export const BCRYPT_ROUNDS = 12;
