// Display only. Match by stable edition key, never player name or upgraded rating.
// December archive: fc27_all.csv and fc27_icons.csv use PAC through PHY,
// futbin_special.csv uses keeper facets for GK. K distinguishes these rows.
// Each pair of digits is one field. Missing or conflicting rows stay empty.
import data from "./card-attributes.json";

const index: Readonly<Record<string, string>> = data;
export function cardAttributes(id: string): string | undefined {
  const fields = index[id];
  return typeof fields === "string" && /^K?\d{12}$/.test(fields) ? fields : undefined;
}
