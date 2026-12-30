// A match starts a fresh view of the friendship thread at lobby acceptance.
export function visibleMessages<T extends { at: string }>(messages: readonly T[], since?: number) {
  return since === undefined ? messages : messages.filter(message => Date.parse(message.at) >= since);
}
