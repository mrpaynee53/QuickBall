// Feedback text rules, used by the form and the server.
export const FEEDBACK_MIN = 5;
export const FEEDBACK_MAX = 1000;

export function parseFeedback(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const text = input.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim();
  return text.length >= FEEDBACK_MIN && text.length <= FEEDBACK_MAX ? text : null;
}
