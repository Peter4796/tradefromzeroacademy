import { createHash } from "node:crypto";

/**
 * A rate-limit key for the requesting client, derived from the forwarded address. It is used only when the
 * deployment declares that a proxy overwrites that header (TRUST_PROXY=1, for example behind Vercel). Otherwise
 * a client could forge the header, so no address-based limit applies. The raw address is never stored: only a
 * truncated hash of it is used as a key.
 */
export function clientKey(headers: Headers, env: Record<string, string | undefined> = process.env): string | null {
  if (env.TRUST_PROXY !== "1") return null;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim();
  if (!forwarded) return null;
  return createHash("sha256").update(forwarded).digest("hex").slice(0, 24);
}
