// Shirt colours of a club on the match pitch. Pure.
export const DEFAULT_HOME_KIT = "#26e0ff";
export const DEFAULT_AWAY_KIT = "#e8c766";

export function parseKit(value: unknown): string | null {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

/** Home wears its home kit, away its away kit. If they look alike, the away side switches to white or black. */
export function matchKits(homeKit: string | null, awayKit: string | null): { home: string; away: string } {
  const home = parseKit(homeKit) ?? DEFAULT_HOME_KIT;
  let away = parseKit(awayKit) ?? DEFAULT_AWAY_KIT;
  const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  if (apart(home, away) < 90) away = apart(home, "#ffffff") > apart(home, "#111111") ? "#ffffff" : "#111111";
  return { home, away };
}
