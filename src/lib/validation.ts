// Pure input validation. No imports, so it can be unit-tested directly with node:test.

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const USERNAME_RE = /^[a-z0-9_]+$/;

export function normalizeUsername(input: unknown): string {
  return typeof input === "string" ? input.trim().toLowerCase() : "";
}

export function validateUsername(input: unknown): Result<string> {
  if (typeof input !== "string") return { ok: false, error: "Kullanıcı adı gerekli." };
  const username = normalizeUsername(input);
  if (username.length < 3 || username.length > 20) {
    return { ok: false, error: "Kullanıcı adı 3-20 karakter olmalı." };
  }
  if (!USERNAME_RE.test(username)) {
    return {
      ok: false,
      error: "Kullanıcı adında yalnızca harf (a-z, büyük/küçük fark etmez), rakam ve alt çizgi olabilir.",
    };
  }
  return { ok: true, value: username };
}

export function validatePassword(input: unknown): Result<string> {
  if (typeof input !== "string") return { ok: false, error: "Şifre gerekli." };
  if (input.length < 8) return { ok: false, error: "Şifre en az 8 karakter olmalı." };
  // bcrypt only uses the first 72 BYTES; reject longer input instead of silently truncating.
  if (new TextEncoder().encode(input).length > 72) {
    return { ok: false, error: "Şifre en fazla 72 bayt (yaklaşık 72 karakter) olabilir." };
  }
  return { ok: true, value: input };
}

export function validateDisplayName(input: unknown): Result<string> {
  if (typeof input !== "string") return { ok: false, error: "Görünen ad gerekli." };
  const name = input.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 24) {
    return { ok: false, error: "Görünen ad 2-24 karakter olmalı." };
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f<>]/.test(name)) {
    return { ok: false, error: "Görünen ad geçersiz karakter içeriyor." };
  }
  return { ok: true, value: name };
}
