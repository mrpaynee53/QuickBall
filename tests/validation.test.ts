import { test } from "node:test";
import assert from "node:assert/strict";
import { validateUsername, validatePassword, validateDisplayName, normalizeUsername } from "../src/lib/validation.ts";

test("username: valid, normalized to lowercase", () => {
  const r = validateUsername("  Ahmet_09 ");
  assert.deepEqual(r, { ok: true, value: "ahmet_09" });
});

test("username: rejects too short, too long, bad chars, non-string", () => {
  assert.equal(validateUsername("ab").ok, false);
  assert.equal(validateUsername("a".repeat(21)).ok, false);
  assert.equal(validateUsername("ali veli").ok, false);
  assert.equal(validateUsername("ali-veli").ok, false);
  assert.equal(validateUsername("ahmet<script>").ok, false);
  assert.equal(validateUsername(undefined).ok, false);
  assert.equal(validateUsername(123).ok, false);
});

test("username: boundaries 3 and 20 are accepted", () => {
  assert.equal(validateUsername("abc").ok, true);
  assert.equal(validateUsername("a".repeat(20)).ok, true);
});

test("normalizeUsername handles non-strings", () => {
  assert.equal(normalizeUsername(null), "");
  assert.equal(normalizeUsername(" X "), "x");
});

test("password: length rules", () => {
  assert.equal(validatePassword("1234567").ok, false);
  assert.equal(validatePassword("12345678").ok, true);
  assert.equal(validatePassword("a".repeat(72)).ok, true);
  assert.equal(validatePassword("a".repeat(73)).ok, false);
  assert.equal(validatePassword(undefined).ok, false);
});

test("password: limit is in bytes (bcrypt), not characters", () => {
  // 'ş' is 2 bytes in UTF-8: 37 chars = 74 bytes > 72
  assert.equal(validatePassword("ş".repeat(37)).ok, false);
  assert.equal(validatePassword("ş".repeat(36)).ok, true);
});

test("displayName: trims, collapses spaces, enforces length", () => {
  assert.deepEqual(validateDisplayName("  Ali   Veli "), { ok: true, value: "Ali Veli" });
  assert.equal(validateDisplayName("A").ok, false);
  assert.equal(validateDisplayName("a".repeat(25)).ok, false);
  assert.equal(validateDisplayName(null).ok, false);
});

test("displayName: rejects angle brackets and control characters", () => {
  assert.equal(validateDisplayName("<b>Ali</b>").ok, false);
  assert.equal(validateDisplayName("Ali\u0000Veli").ok, false);
});
