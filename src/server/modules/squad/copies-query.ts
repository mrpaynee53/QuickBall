// Parsing of the card picker query (Team page). Pure: no database, no framework imports.
import { COLLECTION_POSITIONS, normalizeSearch } from "../inventory/collection-query.ts";

// Include enough cards for a full strip even when all 16 squad slots sort first.
export const PICKER_PAGE_SIZE = 32;

export type PickerQuery = { q: string; position: string | null; page: number };

export function parsePickerQuery(params: URLSearchParams): PickerQuery {
  const q = normalizeSearch((params.get("q") ?? "").slice(0, 60));
  const pos = (params.get("position") ?? "").toUpperCase();
  const position = COLLECTION_POSITIONS.includes(pos) ? pos : null;
  const rawPage = Number(params.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 10_000 ? rawPage : 1;
  return { q, position, page };
}
