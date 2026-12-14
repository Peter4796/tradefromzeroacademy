"use client";

import { useSyncExternalStore } from "react";

/**
 * Reads the browser's IANA timezone. The server renders no value (null), and the browser value appears after
 * hydration, so the server and first client render agree. Nothing is saved until the user submits the settings form.
 */
function subscribe() {
  return () => {};
}

export function BrowserTimezone({ targetId }: { targetId: string }) {
  const zone = useSyncExternalStore(
    subscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || null,
    () => null,
  );
  if (!zone) return null;
  return (
    <p className="mt-2 text-sm text-slate-700">
      Your browser reports <span className="font-medium text-navy-950">{zone}</span>.{" "}
      <button
        type="button"
        onClick={() => {
          const input = document.getElementById(targetId) as HTMLInputElement | null;
          if (input) input.value = zone;
        }}
        className="font-medium text-navy-950 underline underline-offset-4"
      >
        Use this timezone
      </button>
    </p>
  );
}
