/**
 * Session cookie policy. Pure: no framework imports, so it can be tested directly.
 */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/**
 * Decides the cookie's Secure flag. Pure, so it can be tested without a request.
 * - x-forwarded-proto is believed only when TRUST_PROXY=1. Otherwise a client could send it freely.
 * - Without a trusted proxy, a localhost host means plain HTTP; any other host follows the configured site URL.
 */
export function decideCookieSecure(input: { forwardedProto: string | null; host: string | null; siteUrl: string; trustProxy: boolean }): boolean {
  if (input.trustProxy && input.forwardedProto) {
    const proto = input.forwardedProto.split(",")[0].trim().toLowerCase();
    if (proto === "https") return true;
    if (proto === "http") return false;
  }
  if (LOCAL_HOST.test(input.host ?? "")) return false;
  return input.siteUrl.startsWith("https://");
}

