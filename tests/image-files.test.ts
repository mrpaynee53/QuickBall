import { test } from "node:test";
import assert from "node:assert/strict";
import { playerSlug, playersNeedingImages, slugFromFileName } from "../src/server/modules/cards/image-files.ts";

test("playerSlug: accents and punctuation become a clean slug", () => {
  assert.equal(playerSlug("kylian mbappe"), "kylian-mbappe");
  assert.equal(playerSlug("Kylian Mbappé"), "kylian-mbappe");
  assert.equal(playerSlug("n'golo kante"), "n-golo-kante");
  assert.equal(playerSlug("  --x--  "), "x");
});

test("slugFromFileName: supported extensions only, case-insensitive", () => {
  assert.equal(slugFromFileName("kylian-mbappe.webp"), "kylian-mbappe");
  assert.equal(slugFromFileName("Pele.PNG"), "pele");
  assert.equal(slugFromFileName("notes.txt"), null);
  assert.equal(slugFromFileName(".gitkeep"), null);
  assert.equal(slugFromFileName(".png"), null);
});

test("playersNeedingImages: groups versions of one player, applies the OVR threshold, best first", () => {
  const cards = [
    { normName: "kylian mbappe", playerName: "Kylian Mbappé", ovr: 91 },
    { normName: "kylian mbappe", playerName: "Kylian Mbappé", ovr: 92 },
    { normName: "kylian mbappe", playerName: "Kylian Mbappé", ovr: 80 },
    { normName: "some silver", playerName: "Some Silver", ovr: 70 },
    { normName: "erling haaland", playerName: "Erling Haaland", ovr: 90 },
  ];
  const list = playersNeedingImages(cards, 85);
  assert.deepEqual(list.map((p) => [p.slug, p.maxOvr, p.cards]), [
    ["kylian-mbappe", 92, 2],
    ["erling-haaland", 90, 1],
  ]);
});

test("playersNeedingImages: different norm names with one slug are flagged", () => {
  const cards = [
    { normName: "a b", playerName: "A B", ovr: 90 },
    { normName: "a-b", playerName: "A-B", ovr: 90 },
  ];
  const [p] = playersNeedingImages(cards, 85);
  assert.equal(p.collision, true);
});
