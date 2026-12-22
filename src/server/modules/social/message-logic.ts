export const MAX_MESSAGE = 300;

/** Trimmed message text, or null when empty, too long or not text. */
export function parseMessage(input: unknown): string | null {
  const text = typeof input === "string" ? input.trim() : "";
  return text.length > 0 && text.length <= MAX_MESSAGE ? text : null;
}
