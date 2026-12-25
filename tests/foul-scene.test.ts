import { test } from "node:test";
import assert from "node:assert/strict";
import { simulateMatch } from "../src/engine/match/index.ts";
import { buildBotTeam } from "../src/server/modules/matches/bot-team.ts";
import { eventTimes } from "../src/components/matches/replay-logic.ts";
import { FOUL_LUNGE_MS, frameAt } from "../src/components/matches/pitch-logic.ts";

test("ordinary fouls never cut the play, a sending-off is shown as a tackle", () => {
  let reds = 0;
  for (let n = 0; n < 60; n++) {
    const lineups = { home: buildBotTeam("medium"), away: buildBotTeam("medium") };
    const { events } = simulateMatch({ seed: `foul-${n}`, ...lineups });
    const times = eventTimes(events);
    events.forEach((e, i) => {
      if (e.type !== "foul") return;
      const frame = frameAt(lineups, events, times, times[i] + FOUL_LUNGE_MS + 10);
      const red = events.some((x, j) => x.type === "red_card" && times[j] === times[i]);
      if (!red) return void (frame.banner !== "Kırmızı kart" && assert.equal(frame.foul ?? null, null));
      if (frame.foul) reds++;
    });
  }
  assert.ok(reds > 0);
});
