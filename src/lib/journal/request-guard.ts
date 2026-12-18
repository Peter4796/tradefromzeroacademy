/**
 * Same-origin check for state-changing route handlers. A cross-site page cannot make the browser send a valid Origin
 * header for this host, so a mismatch or a missing header is refused.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Keeps a download file name to plain ASCII, so it cannot break the header or inject markup. */
export function safeFilename(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 80) || "file";
}
