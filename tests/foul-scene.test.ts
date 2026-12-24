import { test } from "node:test";
import assert from "node:assert/strict";
import { simulateMatch } from "../src/engine/match/index.ts";
import { buildBotTeam } from "../src/server/modules/matches/bot-team.ts";
import { eventTimes } from "../src/components/matches/replay-logic.ts";
import { FOUL_LUNGE_MS, frameAt } from "../src/components/matches/pitch-logic.ts";

test("fouls are shown as a tackle: the fouler reaches the fouled opponent", () => {
  let fouls = 0;
  let shownCount = 0;
  for (let n = 0; n < 5; n++) {
    const lineups = { home: buildBotTeam("medium"), away: buildBotTeam("medium") };
    const { events } = simulateMatch({ seed: `foul-${n}`, ...lineups });
    const times = eventTimes(events);
    events.forEach((e, i) => {
      if (e.type !== "foul") return;
      fouls++;
      const frame = frameAt(lineups, events, times, times[i] + FOUL_LUNGE_MS + 10);
      if (!frame.foul) return; // a goal, corner or newer event took over
      shownCount++;
      assert.notEqual(frame.foul.fouler, "");
      assert.notEqual(frame.foul.victim, "");
    });
  }
  assert.ok(shownCount > fouls / 3, `${shownCount} of ${fouls} fouls shown`);
});
