"use client";

import { useEffect } from "react";

/**
 * Stores the browser's IANA timezone in a first-party cookie so server-rendered journal pages can group trades in
 * the reader's zone. It stores nothing when the user has not allowed a zone name to be read, and the server ignores
 * the cookie when the user has chosen a timezone manually.
 */
export function BrowserZoneCookie() {
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone) return;
    document.cookie = `tfz_tz=${encodeURIComponent(zone)}; path=/; max-age=31536000; SameSite=Lax`;
  }, []);
  return null;
}
