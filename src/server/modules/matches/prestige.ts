import { toCardViewData, type CardLike } from "../../../components/cards/card-adapter.ts";
import type { QuickballCardData as Card } from "../../../components/cards/card-types.ts";

export const CHAPTER_SIZE = 50;
export const stageNumber = (level: number) => (level - 1) % CHAPTER_SIZE + 1;
export const levelLabel = (level: number) =>
  (level > CHAPTER_SIZE ? "Prestij 1 · " : "") + "Level " + stageNumber(level);

type Rule = { label: string; needed: number; count: (cards: Card[]) => number };
function need(label: string, needed: number, matches: (c: Card) => boolean): Rule {
  return { label: "En az " + needed + " " + label, needed, count: cards => cards.filter(matches).length };
}
function nation(label: string, names: string[], n = 1) {
  return need(label + " oyuncu", n, c => names.includes(c.country ?? ""));
}
function position(pos: string, n = 1) {
  return need(pos + " kartı", n, c => c.positions_raw.split(" ")[0] === pos);
}
function diversity(field: "country" | "club" | "league" | "card_category" | "positions_raw", label: string, needed: number): Rule {
  return {
    label: "En az " + needed + " farklı " + label, needed,
    count: cards => new Set(cards.map(c => field === "positions_raw" ? c.positions_raw.split(" ")[0] : c[field]).filter(Boolean)).size,
  };
}
const special = (c: Card) => ["TOTW", "THUNDERSTRUCK", "UCL"].includes(c.card_category);
const rules: Rule[] = [
  nation("Arjantinli", ["Argentina", "Arjantin"]),
  need("Gold kart", 2, c => c.card_category === "GOLD"),
  position("CM"),
  nation("Brezilyalı", ["Brazil", "Brezilya"]),
  diversity("country", "ülke", 4),
  need("sol bek veya sol kanat", 1, c => /^(LB|LM|LW)\b/.test(c.positions_raw)),
  nation("Fransız", ["France", "Fransa"]),
  need("80 veya altı OVR kart", 1, c => c.ovr <= 80),
  position("CB", 2),
  nation("Türk", ["Turkey", "Türkiye", "Turkiye"], 2),

  nation("İspanyol", ["Spain", "İspanya"]),
  need("Holo kart", 1, c => c.is_holo),
  diversity("club", "kulüp", 3),
  position("ST"),
  nation("Alman", ["Germany", "Almanya"]),
  need("Silver kart", 1, c => c.card_category === "SILVER"),
  nation("Portekizli", ["Portugal", "Portekiz"]),
  position("CDM"),
  diversity("league", "lig", 2),
  need("özel kart (TOTW, UCL veya Thunderstruck)", 1, special),

  nation("İtalyan", ["Italy", "İtalya"]),
  position("RB"),
  need("85+ OVR kart", 3, c => c.ovr >= 85),
  nation("Hollandalı", ["Netherlands", "Holland", "Hollanda"]),
  diversity("card_category", "kart türü", 3),
  position("CAM"),
  nation("İngiliz", ["England", "İngiltere"]),
  need("Bronze kart", 1, c => c.card_category === "BRONZE"),
  need("sağ bek veya sağ kanat", 2, c => /^(RB|RM|RW)\b/.test(c.positions_raw)),
  need("Icon kart", 1, c => c.card_category === "ICON"),

  nation("Belçikalı", ["Belgium", "Belçika"]),
  position("LW"),
  need("80–84 OVR kart", 2, c => c.ovr >= 80 && c.ovr <= 84),
  nation("Hırvat", ["Croatia", "Hırvatistan"]),
  diversity("positions_raw", "ana pozisyon", 6),
  position("LB"),
  nation("Uruguaylı", ["Uruguay"]),
  need("birden fazla pozisyonlu kart", 2, c => c.positions_raw.includes(" ")),
  position("ST", 2),
  need("TOTW kartı", 1, c => c.card_category === "TOTW"),

  nation("Danimarkalı", ["Denmark", "Danimarka"]),
  position("RW"),
  need("90+ OVR kart", 1, c => c.ovr >= 90),
  nation("Polonyalı", ["Poland", "Polonya"]),
  need("85+ OVR kaleci", 1, c => c.ovr >= 85 && c.positions_raw.startsWith("GK")),
  nation("İsviçreli", ["Switzerland", "İsviçre"]),
  need("Gold orta saha", 1, c => c.card_category === "GOLD" && /^(CAM|CM|CDM|LM|RM)\b/.test(c.positions_raw)),
  nation("Japon", ["Japan", "Japonya"]),
  need("88+ OVR kart", 2, c => c.ovr >= 88),
  diversity("country", "ülke", 6),
];

export function requirement(level: number, starters: readonly CardLike[]) {
  if (level <= CHAPTER_SIZE) return null;
  const rule = rules[level - CHAPTER_SIZE - 1];
  if (!rule) throw new RangeError("Invalid prestige level");
  const count = rule.count(starters.slice(0, 11).map(toCardViewData));
  return { label: rule.label, count, needed: rule.needed, met: count >= rule.needed };
}
