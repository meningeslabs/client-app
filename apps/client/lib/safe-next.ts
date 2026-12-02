/** Only allow same-origin, absolute-path redirects. Prevents open redirects. */
export function safeNextPath(value: string | null | undefined, fallback = "/dashboard") {
  if (!value) return fallback;
  // Browsers normalise "\" to "/", so "/\evil.com" would become "//evil.com".
  if (value.includes("\\")) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.startsWith("/auth")) return fallback;
  return value;
}
