// Turkish text for the important match events. Pure. The user's team is always "home".
import type { MatchEvent } from "../../../engine/match/types.ts";

export type CommentaryLine = { time: string; text: string; side: "home" | "away" | null; goal: boolean; minute: number; extra: number; halftime: boolean };

export function commentary(events: readonly MatchEvent[], names: ReadonlyMap<string, string>): CommentaryLine[] {
  const who = (id?: string): string => (id ? (names.get(id) ?? "?") : "?");
  const lines: CommentaryLine[] = [];
  for (const e of events) {
    let text: string | null = null;
    switch (e.type) {
      case "goal":
        text = `GOL! ${who(e.playerId)}${e.assistId ? ` (asist: ${who(e.assistId)})` : ""} · ${e.score!.home}-${e.score!.away}`;
        break;
      case "save":
        text = `${who(e.playerId)} vurdu, ${who(e.keeperId)} kurtardı.`;
        break;
      case "post":
        text = `${who(e.playerId)} direğe nişanladı!`;
        break;
      case "miss":
        text = `${who(e.playerId)} auta attı.`;
        break;
      case "substitution":
        text = `Oyuncu değişikliği: ${who(e.playerId)} girdi, ${who(e.outId)} çıktı.`;
        break;
      case "halftime":
        text = "İlk yarı sona erdi.";
        break;
      case "fulltime":
        text = "Maç sona erdi.";
        break;
    }
    if (text === null) continue;
    lines.push({
      time: e.extra > 0 ? `${e.minute}+${e.extra}'` : `${e.minute}'`,
      text,
      side: e.team ?? null,
      goal: e.type === "goal",
      minute: e.minute,
      extra: e.extra,
      halftime: e.type === "halftime",
    });
  }
  return lines;
}
