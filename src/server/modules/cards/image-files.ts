// Pure helpers for card images that live in public/cards/players/. No database, no framework
// imports, so they can be unit-tested with node:test and reused by scripts/link-card-images.ts.
//
// Convention: one image per PLAYER, named after the player's norm_name as a slug, e.g.
// "Kylian Mbappé" -> kylian-mbappe.webp. Every card of that player (Holo, TOTW, ...) that
// meets the OVR threshold uses it. Players without a file keep the silhouette.

export const IMAGE_EXTENSIONS = [".webp", ".png", ".jpg", ".jpeg", ".svg"] as const;

export function playerSlug(normName: string): string {
  return normName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "kylian-mbappe.webp" -> "kylian-mbappe". Null for unsupported extensions or an empty name. */
export function slugFromFileName(file: string): string | null {
  const lower = file.toLowerCase();
  const ext = IMAGE_EXTENSIONS.find((e) => lower.endsWith(e));
  if (!ext) return null;
  const slug = lower.slice(0, -ext.length);
  return slug ? slug : null;
}

export type CardForImages = { normName: string; playerName: string; ovr: number };

export type PlayerImageEntry = {
  slug: string;
  /** Name to show in the to-do list (the name of the player's highest card). */
  displayName: string;
  /** Highest OVR among this player's cards. */
  maxOvr: number;
  /** How many cards of this player meet the threshold. */
  cards: number;
  /** More than one norm_name produces this slug: they would share one image. */
  collision: boolean;
};

/** Players that have at least one card with OVR >= minOvr, best player first. */
export function playersNeedingImages(cards: readonly CardForImages[], minOvr: number): PlayerImageEntry[] {
  const bySlug = new Map<string, { entry: PlayerImageEntry; norms: Set<string> }>();
  for (const c of cards) {
    if (c.ovr < minOvr) continue;
    const slug = playerSlug(c.normName);
    if (!slug) continue;
    let rec = bySlug.get(slug);
    if (!rec) {
      rec = { entry: { slug, displayName: c.playerName, maxOvr: c.ovr, cards: 0, collision: false }, norms: new Set() };
      bySlug.set(slug, rec);
    }
    rec.entry.cards++;
    rec.norms.add(c.normName);
    if (c.ovr > rec.entry.maxOvr) {
      rec.entry.maxOvr = c.ovr;
      rec.entry.displayName = c.playerName;
    }
  }
  const out = [...bySlug.values()].map(({ entry, norms }) => ({ ...entry, collision: norms.size > 1 }));
  return out.sort((a, b) => b.maxOvr - a.maxOvr || a.displayName.localeCompare(b.displayName));
}
