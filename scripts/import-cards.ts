// Imports the combined card file into the Card table.
//
//   node --env-file=.env scripts/import-cards.ts [file] [--write]
//
// Without --write it only checks the file and prints a report (no database connection).
// With --write it creates new cards and updates changed ones. It is safe to run again:
// card_key is the id, nothing is duplicated, imageUrl is never touched, and cards that are
// missing from the file are reported but never deleted (players may already own them).

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseCardsCsv, type CardsImportReport, type ImportCard } from "../src/server/modules/cards/cards-csv.ts";

const DEFAULT_FILE = "data/quickball_cards_100pct.csv";
const args = process.argv.slice(2);
const write = args.includes("--write");
const file = args.find((a) => !a.startsWith("--")) ?? DEFAULT_FILE;

function sameCard(a: ImportCard, b: ImportCard): boolean {
  return (
    a.playerName === b.playerName &&
    a.normName === b.normName &&
    a.category === b.category &&
    a.isHolo === b.isHolo &&
    a.ovr === b.ovr &&
    a.positions.join(",") === b.positions.join(",") &&
    a.hiddenPositions === b.hiddenPositions &&
    a.country === b.country &&
    a.club === b.club &&
    a.league === b.league
  );
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function printReport(r: CardsImportReport): void {
  console.log(`Dosya: ${file}`);
  console.log(`Veri satırı: ${r.dataRows} | geçerli kart: ${r.keptCards} | hata: ${r.errors.length}`);
  console.log("Kategori:", r.countsByCategory);
  console.log("Havuz:", r.countsByPool);
  for (const pool of ["STANDARD", "SPECIAL", "ICON"] as const) {
    const line = Object.entries(r.ovrByPool[pool])
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([ovr, n]) => `${ovr}:${n}`)
      .join(" ");
    console.log(`OVR dağılımı ${pool}: ${line}`);
  }
  console.log(`"League" yer tutucusu temizlenen kart: ${r.leaguePlaceholdersCleared}`);
  console.log(`Gizli pozisyonu (+N) olan kart: ${r.cardsWithHiddenPositions}`);
}

async function main(): Promise<void> {
  const { ok, cards, report } = parseCardsCsv(readFileSync(file, "utf8"));
  printReport(report);

  if (!ok) {
    console.error(`\nDosyada ${report.errors.length} hata var, veritabanına HİÇBİR ŞEY yazılmadı. İlk hatalar:`);
    for (const e of report.errors.slice(0, 30)) console.error(`  satır ${e.line}: ${e.reason}  [${e.sample}]`);
    process.exitCode = 1;
    return;
  }
  if (!write) {
    console.log("\nSadece kontrol yapıldı (veritabanına yazılmadı). Yazmak için --write ekle.");
    return;
  }

  const { PrismaClient } = createRequire(import.meta.url)("@prisma/client") as typeof import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const existingRows = await prisma.card.findMany({
      select: {
        id: true, playerName: true, normName: true, category: true, isHolo: true, ovr: true,
        positions: true, hiddenPositions: true, country: true, club: true, league: true,
      },
    });
    const existing = new Map(existingRows.map((r) => [r.id, r]));
    const toCreate: ImportCard[] = [];
    const toUpdate: ImportCard[] = [];
    let unchanged = 0;
    for (const c of cards) {
      const e = existing.get(c.id);
      if (!e) toCreate.push(c);
      else if (!sameCard(c, e)) toUpdate.push(c);
      else unchanged++;
    }
    const csvIds = new Set(cards.map((c) => c.id));
    const missingFromFile = existingRows.filter((r) => !csvIds.has(r.id)).length;

    for (const part of chunks(toCreate, 1000)) {
      await prisma.card.createMany({ data: part, skipDuplicates: true });
    }
    for (const part of chunks(toUpdate, 50)) {
      await prisma.$transaction(
        part.map((c) => {
          const { id, ...data } = c; // imageUrl is not in ImportCard, so it is never overwritten
          return prisma.card.update({ where: { id }, data });
        }),
      );
    }

    const total = await prisma.card.count();
    console.log(`\nYazıldı: ${toCreate.length} yeni, ${toUpdate.length} güncellendi, ${unchanged} aynı kaldı.`);
    console.log(`Dosyada olmayıp veritabanında kalan kart: ${missingFromFile} (silinmez).`);
    console.log(`Veritabanındaki toplam kart: ${total}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
