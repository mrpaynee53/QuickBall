import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BufferSource, Input, MP4 } from "mediabunny";

test("victory timeline has finite camera samples and ends in sync with the AAC track", async () => {
  const frames: number[][] = JSON.parse(readFileSync("public/victory-motion.json", "utf8"));
  assert.equal(frames.length, 1575);
  for (const frame of frames) {
    assert.equal(frame.length, 5);
    assert.ok(frame.every(Number.isFinite));
    assert.ok(frame[2] > 0 && Math.abs(frame[4]) <= 1);
  }
  assert.equal(frames.at(-1)?.[4], -1);
  const input = new Input({ source: new BufferSource(readFileSync("public/victory.m4a")), formats: [MP4] });
  try {
    assert.equal(await input.getPrimaryVideoTrack(), null);
    const track = await input.getPrimaryAudioTrack();
    assert.equal(await track?.getCodec(), "aac");
    assert.ok(Math.abs(await input.computeDuration() - frames.length / 60) < 0.05);
  } finally {
    input.dispose();
  }
});
