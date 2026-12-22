// Pure admin rules. The admin is whoever is listed in the ADMIN_USERNAME environment variable.
export const MAX_GRANT = 10_000_000;

export function isAdmin(username: string, allowed: string | undefined): boolean {
  const names = (allowed ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return names.includes(username.toLowerCase());
}

/** A whole number from 1 to MAX_GRANT, otherwise null. */
export function parseGrantAmount(input: unknown): number | null {
  return typeof input === "number" && Number.isInteger(input) && input >= 1 && input <= MAX_GRANT ? input : null;
}
