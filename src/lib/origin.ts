// CSRF defence for cookie-authenticated mutating requests: the browser's Origin
// header must match the host the request was sent to.

export function isSameOrigin(originHeader: string | null, hostHeader: string | null): boolean {
  if (!originHeader || !hostHeader) return false;
  try {
    return new URL(originHeader).host === hostHeader;
  } catch {
    return false;
  }
}
