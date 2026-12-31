// A match starts a fresh view of the friendship thread at lobby acceptance.
export function visibleMessages<T extends { at: string }>(messages: readonly T[], since?: number, until?: number) {
  if (since === undefined && until === undefined) return messages;
  return messages.filter(message => {
    const at = Date.parse(message.at);
    return (since === undefined || at >= since) && (until === undefined || at < until);
  });
}
