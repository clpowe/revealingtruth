// Cookies that mark a request as an editor or a signed-in session. Anything
// else (analytics, consent) leaves the page the same for every visitor.
const SESSION_COOKIE = /^(__Host-)?(astro-session|emdash)/;

/** Whether a Cookie header names an EmDash editor or session cookie. */
export function hasEditorCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return cookieHeader
    .split(";")
    .some((pair) => SESSION_COOKIE.test(pair.split("=", 1)[0].trim()));
}

/** Whether a Cache-Control value marks the response as personal. */
export function isPrivateCacheControl(cacheControl: string | null): boolean {
  return /\b(private|no-store)\b/i.test(cacheControl ?? "");
}
