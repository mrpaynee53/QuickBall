import { test } from "node:test";
import assert from "node:assert/strict";
import { generateSessionToken, hashSessionToken } from "../src/lib/session-token.ts";
import { isSameOrigin } from "../src/lib/origin.ts";

test("session tokens are unique and URL-safe", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const t = generateSessionToken();
    assert.match(t, /^[A-Za-z0-9_-]{43}$/);
    seen.add(t);
  }
  assert.equal(seen.size, 1000);
});

test("token hash is deterministic, differs from the token, and is 64 hex chars", () => {
  const t = generateSessionToken();
  const h = hashSessionToken(t);
  assert.equal(h, hashSessionToken(t));
  assert.notEqual(h, t);
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.notEqual(h, hashSessionToken(generateSessionToken()));
});

test("isSameOrigin: matching host passes", () => {
  assert.equal(isSameOrigin("https://quickball.vercel.app", "quickball.vercel.app"), true);
  assert.equal(isSameOrigin("http://localhost:3000", "localhost:3000"), true);
});

test("isSameOrigin: mismatch, missing or malformed fails", () => {
  assert.equal(isSameOrigin("https://evil.example", "quickball.vercel.app"), false);
  assert.equal(isSameOrigin(null, "quickball.vercel.app"), false);
  assert.equal(isSameOrigin("https://quickball.vercel.app", null), false);
  assert.equal(isSameOrigin("not a url", "quickball.vercel.app"), false);
  assert.equal(isSameOrigin("https://quickball.vercel.app.evil.example", "quickball.vercel.app"), false);
});
