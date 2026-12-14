// Links player images in public/cards/players/ to cards (Card.imageUrl).
//
//   node --env-file=.env scripts/link-card-images.ts [--min-ovr 85] [--write] [--missing-csv path]
//
// Without --write it only reports (no database connection). One image per player, named after
// the slug of norm_name (see image-files.ts). Only cards with OVR >= --min-ovr (default 85) get
// an image; every other card keeps the silhouette. Safe to run again.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseCardsCsv } from "../src/server/modules/cards/cards-csv.ts";
import { playerSlug as slugOf, playersNeedingImages, slugFromFileName } from "../src/server/modules/cards/image-files.ts";

const DATA_FILE = "data/quickball_cards_100pct.csv";
const IMAGE_DIR = "public/cards/players";
const args = process.argv.slice(2);
const write = args.includes("--write");
const valueOf = (flag: string): string | undefined => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const minOvr = Number(valueOf("--min-ovr") ?? "85");
const missingCsv = valueOf("--missing-csv");

async function main(): Promise<void> {
  if (!Number.isInteger(minOvr) || minOvr < 1 || minOvr > 99) {
    console.error("--min-ovr 1-99 arasında bir tam sayı olmalı.");
    process.exit(1);
  }
  const { ok, cards, report } = parseCardsCsv(readFileSync(DATA_FILE, "utf8"));
  if (!ok) {
    console.error(`Kart dosyasında ${report.errors.length} hata var, çıkılıyor.`);
    process.exit(1);
  }

  const files = new Map<string, string>(); // slug -> file name
  if (existsSync(IMAGE_DIR)) {
    for (const f of readdirSync(IMAGE_DIR)) {
      const slug = slugFromFileName(f);
      if (slug) files.set(slug, f);
    }
  }

  const players = playersNeedingImages(cards, minOvr);
  const have = players.filter((p) => files.has(p.slug));
  const missing = players.filter((p) => !files.has(p.slug));
  const knownSlugs = new Set(playersNeedingImages(cards, 1).map((p) => p.slug));
  const unknownFiles = [...files].filter(([slug]) => !knownSlugs.has(slug)).map(([, f]) => f);

  console.log(`Eşik: OVR >= ${minOvr} | bu kartları olan oyuncu: ${players.length}`);
  console.log(`Resmi olan: ${have.length} | resmi eksik: ${missing.length}`);
  if (unknownFiles.length) console.log(`Hiçbir oyuncuyla eşleşmeyen dosya (isim hatası olabilir): ${unknownFiles.join(", ")}`);
  const collisions = players.filter((p) => p.collision);
  if (collisions.length) console.log(`Aynı dosya adını paylaşan farklı oyuncular: ${collisions.map((p) => p.slug).join(", ")}`);

  if (missingCsv) {
    const lines = ["dosya_adi,oyuncu,en_yuksek_ovr,kart_sayisi"].concat(
      missing.map((p) => `${p.slug}.webp,"${p.displayName.replace(/"/g, '""')}",${p.maxOvr},${p.cards}`),
    );
    writeFileSync(missingCsv, lines.join("\n") + "\n", "utf8");
    console.log(`Eksik resim listesi yazıldı: ${missingCsv}`);
  }
  if (!write) {
    console.log("\nSadece rapor (veritabanına yazılmadı). Bağlamak için --write ekle.");
    return;
  }

  const normsBySlug = new Map<string, Set<string>>();
  for (const c of cards) {
    if (c.ovr < minOvr) continue;
    for (const p of have) {
      if (p.slug === slugOf(c.normName)) {
        (normsBySlug.get(p.slug) ?? normsBySlug.set(p.slug, new Set()).get(p.slug)!).add(c.normName);
      }
    }
  }

  const { PrismaClient } = createRequire(import.meta.url)("@prisma/client") as typeof import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    let updated = 0;
    for (const p of have) {
      const norms = [...(normsBySlug.get(p.slug) ?? [])];
      const res = await prisma.card.updateMany({
        where: { normName: { in: norms }, ovr: { gte: minOvr } },
        data: { imageUrl: `/cards/players/${files.get(p.slug)}` },
      });
      updated += res.count;
    }
    console.log(`\nResim bağlanan kart: ${updated}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
