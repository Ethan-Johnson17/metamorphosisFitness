/**
 * Returns `next` if it is a same-site path, otherwise `fallback`. Guards
 * against open redirects such as `//evil.example` or `https://...`.
 */
export function safeNextPath(next: unknown, fallback = "/today"): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
