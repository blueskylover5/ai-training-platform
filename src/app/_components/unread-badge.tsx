"use client";

import { useState } from "react";
import { usePolling } from "./live-updates";

/**
 * The header's count of conversations with something new (CHT-07). The server renders the first
 * number; after that the badge asks every few seconds and whenever a chat has read something, so it
 * appears and clears without reloading, on every page.
 */
export function UnreadBadge({ initial, pollMs, hiddenPollMs }: { initial: number; pollMs: number; hiddenPollMs: number }) {
  const [unread, setUnread] = useState(initial);
  usePolling(
    async () => {
      const response = await fetch("/api/chat/unread", { cache: "no-store" });
      if (response.status === 401) return false;
      if (response.ok) setUnread(((await response.json()) as { unread: number }).unread);
    },
    pollMs,
    hiddenPollMs,
  );
  if (unread <= 0) return null;
  return (
    <span className="min-w-5 rounded-full bg-brand px-1.5 text-center text-xs leading-5 font-semibold text-white tabular-nums">
      {unread}
      <span className="sr-only"> with new messages</span>
    </span>
  );
}
